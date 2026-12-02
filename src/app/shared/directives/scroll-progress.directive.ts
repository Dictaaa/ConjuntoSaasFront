import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject, input } from '@angular/core';

/**
 * appScrollProgress            -> --progress (0..1) según el scroll de toda la página
 * appScrollProgress="element"  -> --progress según cuánto se ha recorrido ese elemento
 */
@Directive({ selector: '[appScrollProgress]', standalone: true })
export class ScrollProgressDirective implements OnInit, OnDestroy {
  readonly mode = input<string>('page', { alias: 'appScrollProgress' });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private raf = 0;

  private readonly onScroll = () => {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.update(); });
  };

  ngOnInit(): void {
    this.zone.runOutsideAngular(() => {
      addEventListener('scroll', this.onScroll, { passive: true });
      addEventListener('resize', this.onScroll);
    });
    this.update();
  }

  private update(): void {
    let p: number;
    if (this.mode() === 'element') {
      const r = this.el.getBoundingClientRect();
      p = (innerHeight * 0.65 - r.top) / r.height;
    } else {
      const max = document.documentElement.scrollHeight - innerHeight;
      p = max > 0 ? scrollY / max : 0;
    }
    this.el.style.setProperty('--progress', Math.min(1, Math.max(0, p)).toFixed(4));
  }

  ngOnDestroy(): void {
    removeEventListener('scroll', this.onScroll);
    removeEventListener('resize', this.onScroll);
    cancelAnimationFrame(this.raf);
  }
}