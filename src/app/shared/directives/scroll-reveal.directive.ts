import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';
import { prefersReducedMotion } from './motion.util';

type Variant = 'up' | 'down' | 'left' | 'right' | 'scale' | 'fade';

const FROM: Record<Variant, string> = {
  up: 'translate3d(0, 28px, 0)',
  down: 'translate3d(0, -28px, 0)',
  left: 'translate3d(-36px, 0, 0)',
  right: 'translate3d(36px, 0, 0)',
  scale: 'scale(.92)',
  fade: 'none',
};

/** <div appScrollReveal> · appScrollReveal="left" · [revealDelay]="120" */
@Directive({ selector: '[appScrollReveal]', standalone: true })
export class ScrollRevealDirective implements OnInit, OnDestroy {
  readonly variant = input<string>('up', { alias: 'appScrollReveal' });
  readonly revealDelay = input(0);
  readonly revealDuration = input(750);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private io?: IntersectionObserver;
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;

    const v = (this.variant() || 'up') as Variant;
    const s = this.el.style;
    s.opacity = '0';
    s.transform = FROM[v] ?? FROM.up;
    s.willChange = 'opacity, transform';

    this.io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.show();
        this.io?.disconnect();
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    this.io.observe(this.el);
  }

  private show(): void {
    const d = this.revealDuration();
    const delay = this.revealDelay();
    const s = this.el.style;
    s.transition = `opacity ${d}ms ease ${delay}ms, transform ${d}ms cubic-bezier(.2,.7,.2,1) ${delay}ms`;
    s.opacity = '1';
    s.transform = 'none';
    // Limpia los estilos inline para no pelear con los :hover del componente.
    this.timer = setTimeout(() => {
      s.removeProperty('transition');
      s.removeProperty('transform');
      s.removeProperty('opacity');
      s.removeProperty('will-change');
    }, d + delay + 80);
  }

  ngOnDestroy(): void {
    this.io?.disconnect();
    clearTimeout(this.timer);
  }
}