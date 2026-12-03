import { computed, signal } from '@angular/core';
import { Camera, fitCamera, panBy, svgPoint, viewBox, wheelFactor, zoomAt } from './map-dom';

/**
 * Visor de un plano (editor y vista): un <svg> que llena su recuadro y muestra la parte del lienzo que dice la cámara.
 * Rueda = zoom hacia el cursor; arrastrar con los botones de `panButtons` = mover la vista.
 * Uso: attach(recuadro) cuando exista, y conectar wheel / panStart / panMove / panEnd a los eventos del <svg>.
 */
export class MapViewport {
  readonly camera = signal<Camera>({ x: 0, y: 0, zoom: 1 });
  /** Tamaño del recuadro en píxeles. */
  readonly screen = signal({ w: 800, h: 600 });
  readonly panning = signal(false);
  readonly zoom = computed(() => this.camera().zoom);
  readonly viewBox = computed(() => viewBox(this.camera(), this.screen()));
  /** Rectángulo visible del lienzo. */
  readonly view = computed(() => { const c = this.camera(), s = this.screen(); return { x: c.x, y: c.y, w: s.w / c.zoom, h: s.h / c.zoom }; });

  private pan: { x: number; y: number; from: Camera; moved: boolean; svg: SVGSVGElement; pointerId: number } | null = null;
  private observer: ResizeObserver | null = null;
  private pendingFit = true;
  /** Hubo arrastre en el último gesto (para no tomarlo como clic). */
  dragged = false;

  /**
   * @param canvas tamaño del lienzo a encuadrar (null mientras no ha cargado).
   * @param panButtons botones del mouse que mueven la vista (0 izquierdo, 1 central, 2 derecho).
   */
  constructor(private readonly canvas: () => { w: number; h: number } | null, private readonly panButtons: number[] = [1, 2]) {}

  /** Empieza a medir el recuadro; encuadra el lienzo la primera vez (y tras requestFit). */
  attach(el: HTMLElement): void {
    if (this.observer || typeof ResizeObserver === 'undefined') return;
    this.observer = new ResizeObserver(() => {
      this.screen.set({ w: Math.max(100, el.clientWidth), h: Math.max(100, el.clientHeight) });
      if (this.pendingFit) this.fit();
    });
    this.observer.observe(el);
  }

  detach(): void {
    this.observer?.disconnect();
    this.observer = null;
  }

  /** Encuadra cuando el lienzo y el recuadro estén listos (al cargar otro plano). */
  requestFit(): void {
    this.pendingFit = true;
    if (this.observer) queueMicrotask(() => this.fit());
  }

  fit(): void {
    const c = this.canvas();
    if (!c || !this.observer) return;
    this.pendingFit = false;
    this.camera.set(fitCamera(c, this.screen()));
  }

  /** Botones de zoom: hacia el centro de lo que se ve. */
  zoomBy(dir: 1 | -1): void {
    const v = this.view();
    this.camera.update((c) => zoomAt(c, dir > 0 ? 1.25 : 0.8, [v.x + v.w / 2, v.y + v.h / 2]));
  }

  wheel(ev: WheelEvent, svg: SVGSVGElement): void {
    ev.preventDefault();
    this.camera.update((c) => zoomAt(c, wheelFactor(ev.deltaY, ev.deltaMode), svgPoint(svg, ev)));
  }

  /** true si este botón mueve la vista (y empezó a hacerlo). */
  panStart(ev: PointerEvent, svg: SVGSVGElement): boolean {
    this.dragged = false;
    if (!this.panButtons.includes(ev.button)) return false;
    if (ev.button !== 0) ev.preventDefault();
    // El puntero se captura al empezar a arrastrar, no antes: así un clic simple sigue llegando al elemento.
    this.pan = { x: ev.clientX, y: ev.clientY, from: this.camera(), moved: false, svg, pointerId: ev.pointerId };
    return true;
  }

  /** true si está moviendo la vista (el evento ya se usó). */
  panMove(ev: PointerEvent): boolean {
    const p = this.pan;
    if (!p) return false;
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < 4) return true;
    if (!p.moved) {
      p.moved = true;
      this.panning.set(true);
      p.svg.setPointerCapture?.(p.pointerId);
    }
    this.camera.set(panBy(p.from, dx, dy));
    return true;
  }

  /** true si terminó un movimiento de la vista. */
  panEnd(): boolean {
    const p = this.pan;
    if (!p) return false;
    this.pan = null;
    this.dragged = p.moved;
    this.panning.set(false);
    return true;
  }
}
