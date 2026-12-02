import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject, input } from '@angular/core';
import { prefersReducedMotion } from './motion.util';

/** Inclina el elemento siguiendo el mouse. No actúa en pantallas táctiles. */
@Directive({ selector: '[appTilt]', standalone: true })
export class TiltDirective implements OnInit, OnDestroy {
  readonly tiltMax = input(5);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);

  private readonly onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = this.el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const m = this.tiltMax() * 2;
    this.el.style.transform = `perspective(1100px) rotateY(${(x * m).toFixed(2)}deg) rotateX(${(-y * m).toFixed(2)}deg)`;
  };
  private readonly onLeave = () => (this.el.style.transform = '');

  ngOnInit(): void {
    if (prefersReducedMotion()) return;
    this.el.style.transition = 'transform .25s ease-out';
    this.el.style.willChange = 'transform';
    this.zone.runOutsideAngular(() => {
      this.el.addEventListener('pointermove', this.onMove);
      this.el.addEventListener('pointerleave', this.onLeave);
    });
  }

  ngOnDestroy(): void {
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerleave', this.onLeave);
  }
}