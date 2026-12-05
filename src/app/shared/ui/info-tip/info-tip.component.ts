import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, input, signal, viewChild } from '@angular/core';

let nextId = 0;

/**
 * Ícono (i) con una explicación corta. Se abre al pasar el mouse, al enfocarlo con el teclado o al tocarlo
 * (celular); se cierra al salir, con Escape o tocando fuera. La burbuja usa posición fija para no quedar cortada
 * dentro de modales o tarjetas con desplazamiento.
 */
@Component({
  selector: 'app-info-tip',
  standalone: true,
  template: `
    <button #btn type="button" class="tip" [attr.aria-label]="'Ayuda: ' + (label() || 'más información')"
            [attr.aria-expanded]="open()" [attr.aria-describedby]="open() ? id : null"
            (click)="toggle($event)" (mouseenter)="show()" (mouseleave)="hoverHide()" (focus)="show()" (blur)="hide()">
      <span class="material-symbols-outlined" aria-hidden="true">info</span>
    </button>
    @if (open()) {
      <span class="bubble" role="tooltip" [id]="id" [style.top.px]="pos().top" [style.left.px]="pos().left"
            [class.above]="pos().above" (mouseenter)="hovering = true" (mouseleave)="hovering = false; hide()">
        @if (label()) { <b>{{ label() }}</b> }
        {{ text() }}
      </span>
    }
  `,
  styleUrl: './info-tip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoTipComponent {
  readonly text = input.required<string>();
  /** Título de la burbuja (normalmente el nombre del campo). */
  readonly label = input<string>('');

  readonly id = `info-tip-${++nextId}`;
  readonly open = signal(false);
  readonly pos = signal({ top: 0, left: 0, above: false });
  readonly width = computed(() => Math.min(300, window.innerWidth - 24));
  hovering = false;
  private pinned = false;

  private readonly btn = viewChild.required<ElementRef<HTMLButtonElement>>('btn');

  show(): void {
    const r = this.btn().nativeElement.getBoundingClientRect();
    const w = this.width();
    const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
    // Abajo si hay espacio; si no, arriba.
    const above = window.innerHeight - r.bottom < 180 && r.top > 180;
    this.pos.set({ top: above ? r.top - 8 : r.bottom + 8, left, above });
    this.open.set(true);
  }

  hide(): void {
    if (!this.pinned) this.open.set(false);
  }

  hoverHide(): void {
    setTimeout(() => { if (!this.hovering) this.hide(); }, 120);
  }

  toggle(e: Event): void {
    e.preventDefault();
    e.stopPropagation(); // no activar el <label> ni enviar formularios
    this.pinned = !this.pinned || !this.open();
    if (this.pinned) this.show();
    else this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: Event): void {
    if (this.open() && !(e.target instanceof Node && this.btn().nativeElement.parentElement?.contains(e.target))) this.close();
  }

  @HostListener('document:keydown.escape')
  @HostListener('window:scroll')
  @HostListener('window:resize')
  close(): void {
    this.pinned = false;
    this.open.set(false);
  }
}
