import { Component, ElementRef, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AssistantArea, AssistantGuide, AssistantService } from '../../../core/assistant/assistant.service';
import { TourService } from '../../../core/tour/tour.service';

/**
 * Asistente virtual flotante (abajo a la derecha). Responde preguntas, muestra en pantalla dónde están las cosas
 * (reutiliza el resaltado del recorrido guiado) y propone acciones que el usuario confirma o cancela.
 */
@Component({
  selector: 'app-assistant-widget',
  standalone: true,
  templateUrl: './assistant-widget.component.html',
  styleUrl: './assistant-widget.component.scss',
})
export class AssistantWidgetComponent {
  readonly assistant = inject(AssistantService);
  private readonly tour = inject(TourService);
  private readonly router = inject(Router);

  readonly area = input.required<AssistantArea>();
  readonly open = signal(false);
  readonly draft = signal('');

  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  constructor() {
    // Baja al último mensaje cuando llega uno nuevo o cambia una tarjeta
    effect(() => {
      this.assistant.messages();
      this.assistant.loading();
      untracked(() => queueMicrotask(() => {
        const el = this.list()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      }));
    });
  }

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.assistant.welcome(this.area());
      setTimeout(() => this.field()?.nativeElement.focus(), 50);
    }
  }

  submit(event?: Event): void {
    event?.preventDefault();
    const text = this.draft();
    if (!text.trim()) return;
    this.draft.set('');
    this.assistant.send(text, this.area());
  }

  onKey(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) this.submit(e);
    else if (e.key === 'Escape') this.open.set(false);
  }

  ask(text: string): void {
    this.assistant.send(text, this.area());
  }

  /** Cierra el chat y resalta el elemento (si no está visible, p. ej. en el celular, muestra la tarjeta centrada). */
  show(g: AssistantGuide): void {
    this.open.set(false);
    this.tour.highlight([{ target: g.target ?? undefined, icon: 'near_me', title: g.label, text: 'Está aquí. Toca el elemento resaltado cuando cierres este aviso.' }]);
  }

  /** ¿Hay tutorial "Hazlo conmigo" para este tema y el usuario puede hacerlo? */
  canDo(g: AssistantGuide): boolean {
    return !!g.task && this.tour.canRunTask(g.task);
  }

  doWithMe(g: AssistantGuide): void {
    this.open.set(false);
    if (g.task) this.tour.startTask(g.task);
  }

  /** Guía ilustrada del Centro de ayuda (solo administración y portal tienen Centro de ayuda). */
  guideLink(g: AssistantGuide): string | null {
    const area = this.area();
    return g.task && (area === 'admin' || area === 'portal') ? `/${area}/ayuda/${g.task}` : null;
  }

  go(route: string): void {
    this.open.set(false);
    void this.router.navigateByUrl(route);
  }

  startTour(): void {
    this.open.set(false);
    this.tour.start(this.area());
  }

  confirm(i: number): void { this.assistant.confirm(i, this.area()); }
  cancel(i: number): void { this.assistant.cancel(i); }
  reset(): void { this.assistant.reset(this.area()); }
}
