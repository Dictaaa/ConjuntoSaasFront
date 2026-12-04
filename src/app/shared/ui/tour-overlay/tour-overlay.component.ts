import { Component, DestroyRef, ElementRef, HostListener, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { TourStep } from '../../../core/tour/tour.models';
import { TourService } from '../../../core/tour/tour.service';

interface Box { top: number; left: number; width: number; height: number; }
interface CardPos { top: number; left: number; placement: 'right' | 'left' | 'bottom' | 'top' | 'center'; }

const PAD = 6;          // margen del resaltado alrededor del elemento
const GAP = 14;         // distancia entre el resaltado y la tarjeta
const CARD_W = 340;
const EDGE = 12;        // margen mínimo con el borde de la pantalla
const WAIT_MS = 5000;   // cuánto esperar a que aparezca el elemento (carga de la página, apertura de un formulario)
const POLL_MS = 150;

/**
 * Capa del recorrido guiado: oscurece la pantalla, resalta el elemento del paso (data-tour) y muestra la tarjeta
 * con el texto al lado. Va una sola vez en app.component; el contenido lo maneja TourService.
 * En los tutoriales de tareas lo resaltado se puede usar (escribir, pulsar) y los pasos `click` avanzan solos.
 */
@Component({
  selector: 'app-tour-overlay',
  standalone: true,
  templateUrl: './tour-overlay.component.html',
  styleUrl: './tour-overlay.component.scss',
})
export class TourOverlayComponent {
  readonly tour = inject(TourService);
  private readonly router = inject(Router);

  readonly hole = signal<Box | null>(null);
  readonly pos = signal<CardPos>({ top: 0, left: 0, placement: 'center' });
  readonly waiting = signal(false);

  /** Zonas que bloquean clics alrededor del hueco (en tutoriales de tareas lo resaltado queda libre para usarlo). */
  readonly shields = computed(() => {
    const h = this.hole();
    if (!h || !this.passThrough()) return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return [
      { top: 0, left: 0, width: vw, height: Math.max(0, h.top) },
      { top: h.top + h.height, left: 0, width: vw, height: Math.max(0, vh - h.top - h.height) },
      { top: h.top, left: 0, width: Math.max(0, h.left), height: h.height },
      { top: h.top, left: h.left + h.width, width: Math.max(0, vw - h.left - h.width), height: h.height },
    ];
  });
  private readonly passThrough = computed(() => this.tour.interactive() || !!this.tour.step()?.click);

  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  private target: HTMLElement | null = null;
  private frame = 0;
  private settle: ReturnType<typeof setTimeout> | undefined;
  private poll: ReturnType<typeof setInterval> | undefined;
  private detachClick: (() => void) | null = null;

  constructor() {
    // Cada vez que cambia el paso: ir a su pantalla si hace falta, esperar el elemento y reposicionar.
    effect(() => {
      const step = this.tour.step();
      const index = this.tour.index();
      untracked(() => this.enter(step, index));
    });

    const reflow = () => this.schedule();
    afterNextRender(() => {
      window.addEventListener('resize', reflow);
      window.addEventListener('scroll', reflow, true);
    });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('resize', reflow);
      window.removeEventListener('scroll', reflow, true);
      this.cleanup();
    });
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (!this.tour.active()) return;
    // En los tutoriales de tareas el usuario está escribiendo en formularios: solo Escape cierra.
    if (e.key === 'Escape') this.tour.finish();
    else if (this.tour.interactive()) return;
    else if (e.key === 'ArrowRight') this.tour.next();
    else if (e.key === 'ArrowLeft') this.tour.prev();
  }

  private cleanup(): void {
    clearTimeout(this.settle);
    clearInterval(this.poll);
    cancelAnimationFrame(this.frame);
    this.detachClick?.();
    this.detachClick = null;
  }

  private enter(step: TourStep | null, index: number): void {
    this.cleanup();
    this.target = null;
    this.hole.set(null);
    this.pos.set({ top: 0, left: 0, placement: 'center' });
    if (!step) return;

    if (step.route && this.router.url.split(/[?#]/)[0] !== step.route) void this.router.navigateByUrl(step.route);
    if (!step.target) return;

    // El elemento puede tardar en aparecer (página cargando, formulario abriéndose): se busca un rato.
    const started = Date.now();
    this.waiting.set(true);
    const tryFind = () => {
      if (this.tour.index() !== index || !this.tour.active()) return clearInterval(this.poll);
      const el = this.findVisible(step.target!);
      if (el) {
        clearInterval(this.poll);
        this.waiting.set(false);
        this.attach(el, step, index);
      } else if (Date.now() - started > WAIT_MS) {
        clearInterval(this.poll);
        this.waiting.set(false); // no está en pantalla: la tarjeta queda centrada con el texto
      }
    };
    this.poll = setInterval(tryFind, POLL_MS);
    tryFind();
  }

  private attach(el: HTMLElement, step: TourStep, index: number): void {
    this.target = el;
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    this.schedule();
    this.settle = setTimeout(() => {
      this.measure();
      // En pasos de escribir se deja el foco en el campo; si no, en la tarjeta (teclado y lectores de pantalla).
      if (!this.tour.interactive()) this.card()?.nativeElement.focus({ preventScroll: true });
    }, 360);

    if (step.click) {
      // Al pulsar lo resaltado (abre un formulario o cambia de pantalla) el tutorial avanza solo.
      const onClick = () => setTimeout(() => { if (this.tour.index() === index) this.tour.next(); }, 250);
      el.addEventListener('click', onClick, { once: true });
      this.detachClick = () => el.removeEventListener('click', onClick);
    }
  }

  /** El mismo data-tour puede estar dos veces (menú lateral y menú móvil): se usa el que se ve. */
  private findVisible(key: string): HTMLElement | null {
    const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${CSS.escape(key)}"]`));
    return all.find((el) => this.rectOf(el) !== null) ?? null;
  }

  private rectOf(el: HTMLElement): DOMRect | null {
    // Los componentes (ej. <app-notification-menu>) son inline: si el host no mide, se mide su primer hijo.
    let r = el.getBoundingClientRect();
    if ((!r.width || !r.height) && el.firstElementChild) r = el.firstElementChild.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  }

  private schedule(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.measure());
  }

  private measure(): void {
    if (!this.tour.active()) return;
    const r = this.target && this.target.isConnected ? this.rectOf(this.target) : null;
    if (!r) {
      this.hole.set(null);
      this.pos.set({ top: 0, left: 0, placement: 'center' });
      return;
    }
    const box: Box = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
    this.hole.set(box);
    this.pos.set(this.place(box));
  }

  /** Lado con espacio: derecha (menú lateral), abajo, izquierda o arriba; si no cabe, centrada. */
  private place(b: Box): CardPos {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(CARD_W, vw - EDGE * 2);
    const h = this.card()?.nativeElement.offsetHeight || 220;
    const clampX = (x: number) => Math.min(Math.max(x, EDGE), vw - w - EDGE);
    const clampY = (y: number) => Math.min(Math.max(y, EDGE), vh - h - EDGE);
    const midY = b.top + b.height / 2 - h / 2;
    const midX = b.left + b.width / 2 - w / 2;

    if (b.left + b.width + GAP + w + EDGE <= vw) return { placement: 'right', left: b.left + b.width + GAP, top: clampY(midY) };
    if (b.top + b.height + GAP + h + EDGE <= vh) return { placement: 'bottom', left: clampX(midX), top: b.top + b.height + GAP };
    if (b.left - GAP - w >= EDGE) return { placement: 'left', left: b.left - GAP - w, top: clampY(midY) };
    if (b.top - GAP - h >= EDGE) return { placement: 'top', left: clampX(midX), top: b.top - GAP - h };
    // Elemento enorme (ej. una tabla): la tarjeta va en la esquina inferior para no taparlo todo
    return { placement: 'bottom', left: vw - w - EDGE, top: vh - h - EDGE };
  }
}
