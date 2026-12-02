import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/** Publica --mx y --my (posición del cursor) para hacer brillos con radial-gradient. */
@Directive({ selector: '[appSpotlight]', standalone: true })
export class SpotlightDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);

  private readonly onMove = (e: PointerEvent) => {
    const r = this.el.getBoundingClientRect();
    this.el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    this.el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  ngOnInit(): void {
    this.zone.runOutsideAngular(() => this.el.addEventListener('pointermove', this.onMove));
  }
  ngOnDestroy(): void {
    this.el.removeEventListener('pointermove', this.onMove);
  }
}