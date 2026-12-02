import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';
import { prefersReducedMotion } from './motion.util';

/** <strong [appCountUp]="240">240</strong> · countSuffix="%" · [countDuration]="1400" */
@Directive({ selector: '[appCountUp]', standalone: true })
export class CountUpDirective implements OnInit, OnDestroy {
  readonly target = input.required<number>({ alias: 'appCountUp' });
  readonly countSuffix = input('');
  readonly countDuration = input(1400);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fmt = new Intl.NumberFormat('es-CO');
  private io?: IntersectionObserver;
  private raf = 0;

  ngOnInit(): void {
    const end = this.target();
    const suffix = this.countSuffix();
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      this.el.textContent = this.fmt.format(end) + suffix;
      return;
    }
    this.el.textContent = '0' + suffix;
    this.io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      this.io?.disconnect();
      this.run(end, suffix);
    }, { threshold: 0.4 });
    this.io.observe(this.el);
  }

  private run(end: number, suffix: string): void {
    const dur = this.countDuration();
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      this.el.textContent = this.fmt.format(Math.round(end * eased)) + suffix;
      if (p < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  ngOnDestroy(): void {
    this.io?.disconnect();
    cancelAnimationFrame(this.raf);
  }
}