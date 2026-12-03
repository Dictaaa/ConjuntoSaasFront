import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MapElement, center, displayLabel, typeDef } from '../../map.models';

/** Tamaño de letra de la etiqueta: el del estilo, o proporcional al elemento (legible en celdas pequeñas). */
export function labelSize(e: MapElement): number {
  if (e.style?.fontSize) return e.style.fontSize;
  if (e.elementType === 'label') return 16;
  const w = e.geometryType === 'circle' ? (e.radius ?? 10) * 2 : e.width ?? 40;
  const h = e.geometryType === 'circle' ? (e.radius ?? 10) * 2 : e.height ?? 20;
  return Math.max(7, Math.min(16, Math.min(w / 4, h / 2.6)));
}

/**
 * Un elemento del plano dentro del <svg> (selector de atributo sobre <g>: los componentes con etiqueta propia no son SVG
 * válido). El color lo decide quien lo usa (estado en la vista, color propio en el editor).
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector -- dentro de <svg> solo sirve un selector de atributo
  selector: 'g[appMapShape]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.transform]': 'transform()', '[class.selected]': 'selected()', '[class.dim]': 'dim()', '[class.clickable]': 'el().isClickable' },
  template: `
    @switch (el().geometryType) {
      @case ('rect') {
        <svg:rect [attr.x]="el().x" [attr.y]="el().y" [attr.width]="el().width" [attr.height]="el().height" rx="2"
          [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" [attr.stroke-dasharray]="dash()" [attr.fill-opacity]="el().style.opacity ?? 1" />
      }
      @case ('circle') {
        <svg:circle [attr.cx]="el().x" [attr.cy]="el().y" [attr.r]="el().radius" [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" />
      }
      @case ('polygon') {
        <svg:polygon [attr.points]="points()" [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" />
      }
      @case ('polyline') {
        <svg:polyline [attr.points]="points()" fill="none" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth() * 3" />
      }
    }
    @if (showIcon()) {
      <svg:text class="icon" [attr.x]="c()[0]" [attr.y]="c()[1]" [attr.font-size]="iconSize()" text-anchor="middle" dominant-baseline="central">{{ icon() }}</svg:text>
    }
    @if (label()) {
      <svg:text class="label" [attr.x]="c()[0]" [attr.y]="labelY()" [attr.font-size]="size()" text-anchor="middle" dominant-baseline="central"
        [attr.fill]="el().elementType === 'label' ? (el().style.fill || '#1f2937') : '#1f2937'">{{ label() }}</svg:text>
    }
  `,
  styles: [`
    :host { cursor: default; }
    :host(.clickable) { cursor: pointer; }
    :host(.dim) { opacity: .35; }
    :host(.selected) rect, :host(.selected) circle, :host(.selected) polygon { stroke: var(--c-primary, #1f6f5c); stroke-width: 3; }
    .label { font-family: var(--font-sans, system-ui, sans-serif); font-weight: 600; pointer-events: none; user-select: none; }
    .icon { font-family: 'Material Symbols Outlined'; fill: #1f2937; pointer-events: none; user-select: none; }
  `],
})
export class MapShapeComponent {
  readonly el = input.required<MapElement>({ alias: 'appMapShape' });
  readonly fillColor = input<string | null>(null, { alias: 'fill' });
  readonly selected = input(false);
  readonly dim = input(false);
  readonly highlight = input(false);

  private readonly def = computed(() => typeDef(this.el().elementType));
  readonly c = computed(() => center(this.el()));
  readonly transform = computed(() => {
    const e = this.el(), [cx, cy] = this.c();
    return e.rotationDeg ? `rotate(${e.rotationDeg} ${cx} ${cy})` : null;
  });
  readonly fill = computed(() => this.fillColor() ?? (this.el().style.fill || this.def().fill));
  readonly stroke = computed(() => (this.highlight() ? '#dc2626' : this.el().style.stroke || this.def().stroke));
  readonly strokeWidth = computed(() => (this.highlight() ? 4 : this.def().outline ? 3 : 1.2));
  readonly dash = computed(() => (this.def().outline ? '10 6' : null));
  readonly points = computed(() => (this.el().geometry?.points ?? []).map(([x, y]) => `${x + this.el().x},${y + this.el().y}`).join(' '));
  readonly icon = computed(() => this.el().style.icon || this.def().icon);
  /** Íconos en los puntos (porterías, equipos) y en zonas sin etiqueta. */
  readonly showIcon = computed(() => this.el().geometryType === 'circle' || (['common_area', 'green_area'].includes(this.el().elementType) && !this.label()));
  readonly iconSize = computed(() => (this.el().geometryType === 'circle' ? (this.el().radius ?? 12) * 1.2 : 24));
  readonly label = computed(() => displayLabel(this.el()));
  readonly size = computed(() => labelSize(this.el()));
  /** En los puntos, la etiqueta va debajo del círculo. */
  readonly labelY = computed(() => (this.el().geometryType === 'circle' ? this.el().y + (this.el().radius ?? 10) + this.size() * 0.9 : this.c()[1]));
}
