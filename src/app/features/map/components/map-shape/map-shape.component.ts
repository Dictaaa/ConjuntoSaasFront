import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MapElement, center, displayLabel, treeBlobs, typeDef } from '../../map.models';

/** Tamaño de letra de la etiqueta: el del estilo, o proporcional al elemento (legible en celdas pequeñas). */
export function labelSize(e: MapElement): number {
  if (e.style?.fontSize) return e.style.fontSize;
  if (e.elementType === 'label') return 16;
  const b = e.geometryType === 'polygon' || e.geometryType === 'polyline' ? polySize(e) : null;
  const w = e.geometryType === 'circle' ? (e.radius ?? 10) * 2 : b ? b[0] : e.width ?? 40;
  const h = e.geometryType === 'circle' ? (e.radius ?? 10) * 2 : b ? b[1] : e.height ?? 20;
  return Math.max(7, Math.min(16, Math.min(w / 4, h / 2.6)));
}

const polySize = (e: MapElement): [number, number] => {
  const pts = e.geometry?.points ?? [];
  if (!pts.length) return [40, 20];
  return [Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]))];
};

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
        @if (el().style.shape === 'ellipse') {
          <svg:ellipse [attr.cx]="c()[0]" [attr.cy]="c()[1]" [attr.rx]="(el().width ?? 0) / 2" [attr.ry]="(el().height ?? 0) / 2"
            [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" [attr.fill-opacity]="el().style.opacity ?? 1" />
        } @else {
        <svg:rect [attr.x]="el().x" [attr.y]="el().y" [attr.width]="el().width" [attr.height]="el().height" rx="2"
          [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" [attr.stroke-dasharray]="dash()" [attr.fill-opacity]="el().style.opacity ?? 1" />
        }
      }
      @case ('circle') {
        @if (el().style.shape === 'tree') {
          <!-- Copa: los círculos con borde y encima los mismos sin borde (se ve un solo contorno ondulado), luces y tronco. -->
          <svg:g class="tree">
            @for (b of blobs(); track $index) { <svg:circle [attr.cx]="el().x + b.x" [attr.cy]="el().y + b.y" [attr.r]="b.r" [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" /> }
            @for (b of blobs(); track $index) { <svg:circle [attr.cx]="el().x + b.x" [attr.cy]="el().y + b.y" [attr.r]="b.r * 0.94" [attr.fill]="fill()" /> }
            @for (b of blobs(); track $index) { <svg:circle [attr.cx]="el().x + b.x - b.r * 0.25" [attr.cy]="el().y + b.y - b.r * 0.25" [attr.r]="b.r * 0.4" fill="#fff" fill-opacity=".16" /> }
            <svg:circle [attr.cx]="el().x" [attr.cy]="el().y" [attr.r]="(el().radius ?? 10) * 0.1" [attr.fill]="stroke()" fill-opacity=".7" />
          </svg:g>
        } @else {
          <svg:circle [attr.cx]="el().x" [attr.cy]="el().y" [attr.r]="el().radius" [attr.fill]="fill()" [attr.stroke]="stroke()" [attr.stroke-width]="strokeWidth()" />
        }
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
    :host(.selected) rect, :host(.selected) circle, :host(.selected) polygon, :host(.selected) ellipse, :host(.selected) polyline { stroke: var(--c-primary, #1f6f5c); stroke-width: 3; }
    :host(.selected) .tree circle { stroke-width: 0; }
    :host(.selected) .tree circle:nth-child(-n + 8) { stroke: var(--c-primary, #1f6f5c); stroke-width: 3; }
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
  readonly showIcon = computed(() => (this.el().geometryType === 'circle' && this.el().style.shape !== 'tree') || (['common_area', 'green_area'].includes(this.el().elementType) && !this.label()));
  readonly iconSize = computed(() => (this.el().geometryType === 'circle' ? (this.el().radius ?? 12) * 1.2 : 24));
  readonly label = computed(() => displayLabel(this.el()));
  readonly blobs = computed(() => treeBlobs(this.el().radius ?? 10));
  readonly size = computed(() => labelSize(this.el()));
  /** En los puntos, la etiqueta va debajo del círculo. */
  readonly labelY = computed(() => (this.el().geometryType === 'circle' ? this.el().y + (this.el().radius ?? 10) + this.size() * 0.9 : this.c()[1]));
}
