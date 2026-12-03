import { Component, ElementRef, HostListener, OnDestroy, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { HasPendingChanges } from '../../../../shared/crud/resource-routes';
import { isApiError } from '../../../../shared/models/api-error';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { MapShapeComponent } from '../../components/map-shape/map-shape.component';
import { fitZoom, nextZoom, svgPoint } from '../../map-dom';
import {
  CatalogItem, ElementType, History, LINK_SOURCES, LinkKey, MapCatalog, MapElement, MapLayer, PALETTE_GROUPS,
  bounds, catalogLabel, center, duplicate, elementsPayload, fromApi, moveTo, newElement, normalizeRotation, resizeTo, restack, sortByZ,
  typeDef, unitGrid, unrotate,
} from '../../map.models';

interface Drag {
  kind: 'move' | 'resize';
  key: string;
  start: [number, number];
  orig: MapElement;
  before: MapElement[];
  moved: boolean;
}

/**
 * Constructor visual del plano (/admin/propiedades/mapa/:id/disenar): se arrastran elementos de la paleta al lienzo, se
 * mueven, redimensionan y rotan, y cada uno se enlaza a la entidad real que representa. Se guarda todo de una vez.
 * Teclado (con el lienzo enfocado): flechas mueven (Mayús = ×10), Supr borra, Ctrl+Z / Ctrl+Y, Ctrl+D duplica, Esc suelta.
 */
@Component({
  selector: 'app-map-editor',
  standalone: true,
  imports: [FormsModule, RouterLink, PageHeaderComponent, LoadingComponent, MapShapeComponent],
  templateUrl: './map-editor.page.html',
  styleUrls: ['../map-pages.scss', './map-editor.page.scss'],
})
export class MapEditorPage implements HasPendingChanges, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();

  readonly layer = signal<MapLayer | null>(null);
  readonly elements = signal<MapElement[]>([]);
  readonly catalog = signal<MapCatalog | null>(null);
  readonly error = signal<string | null>(null);
  readonly bgUrl = signal<string | null>(null);
  readonly selectedKey = signal<string | null>(null);
  readonly zoom = signal(1);
  readonly grid = signal(10);
  readonly snapOn = signal(true);
  readonly saving = signal(false);
  private readonly saved = signal('');
  private readonly history = new History<MapElement[]>();
  /** Fuerza a recalcular canUndo/canRedo (el historial no es una señal). */
  private readonly tick = signal(0);
  private drag: Drag | null = null;

  // Agregar en bloque
  readonly bulkBuildingId = signal<string>('');
  readonly bulkCols = signal(8);

  private readonly svg = viewChild<ElementRef<SVGSVGElement>>('svg');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  readonly palette = PALETTE_GROUPS;
  readonly sorted = computed(() => sortByZ(this.elements()));
  readonly selected = computed(() => this.elements().find((e) => e.key === this.selectedKey()) ?? null);
  readonly selectedDef = computed(() => (this.selected() ? typeDef(this.selected()!.elementType) : null));
  readonly dirty = computed(() => JSON.stringify(elementsPayload(this.elements())) !== this.saved());
  readonly canUndo = computed(() => (this.tick(), this.history.canUndo));
  readonly canRedo = computed(() => (this.tick(), this.history.canRedo));
  readonly canvas = computed(() => ({ w: this.layer()?.canvasWidth ?? 1000, h: this.layer()?.canvasHeight ?? 1000 }));
  readonly step = computed(() => (this.snapOn() ? this.grid() : 0));
  /** Entidades ya ubicadas en este plano (no se repiten). */
  readonly used = computed(() => {
    const out = new Set<string>();
    for (const e of this.elements()) if (e.unitId) out.add(e.unitId);
    for (const e of this.elements()) if (e.parkingSpaceId) out.add(e.parkingSpaceId);
    return out;
  });
  /** Opciones para enlazar el elemento seleccionado. */
  readonly linkOptions = computed(() => {
    const s = this.selected(), def = this.selectedDef(), cat = this.catalog();
    if (!s || !def?.link || !cat) return [];
    const own = s[def.link];
    let items = cat[LINK_SOURCES[def.link].catalog] as CatalogItem[];
    const l = this.layer();
    if (def.link === 'unitId' && l?.floorId) items = items.filter((u) => u.floorId === l.floorId || u.id === own);
    else if (def.link === 'unitId' && l?.buildingId) items = items.filter((u) => u.buildingId === l.buildingId || u.id === own);
    return items.map((i) => ({ id: i.id, label: catalogLabel(i), taken: i.id !== own && this.used().has(i.id) }));
  });
  readonly bulkUnits = computed(() => {
    const cat = this.catalog(), l = this.layer();
    if (!cat) return [];
    const b = this.bulkBuildingId() || l?.buildingId || '';
    return cat.units.filter((u) => (!b || u.buildingId === b) && (!l?.floorId || u.floorId === l.floorId) && !this.used().has(u.id));
  });
  readonly handle = computed(() => {
    const s = this.selected();
    if (!s || (s.geometryType !== 'rect' && s.geometryType !== 'circle')) return null;
    const b = bounds(s), [cx, cy] = center(s);
    return { x: b.x + b.w - 6, y: b.y + b.h - 6, transform: s.rotationDeg ? `rotate(${s.rotationDeg} ${cx} ${cy})` : null };
  });
  readonly linkLabel = (k: LinkKey) => LINK_SOURCES[k].label;

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  ngOnDestroy(): void {
    const u = this.bgUrl();
    if (u) URL.revokeObjectURL(u);
  }

  hasPendingChanges(): boolean {
    return this.dirty() && !this.saving();
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(ev: BeforeUnloadEvent): void {
    if (this.hasPendingChanges()) ev.preventDefault();
  }

  private load(id: string): void {
    this.api.get<any>(`/map/layers/${id}`).subscribe({
      next: (l) => {
        const layer: MapLayer = { ...l, canvasWidth: Number(l.canvasWidth), canvasHeight: Number(l.canvasHeight), elements: [] };
        this.layer.set(layer);
        this.reset((l.elements ?? []).map(fromApi));
        if (l.backgroundFileId) {
          this.api.blob(`/map/layers/${id}/background`).subscribe({ next: (res) => this.bgUrl.set(URL.createObjectURL(res.body ?? new Blob())) });
        }
        queueMicrotask(() => this.fit());
      },
      error: () => this.error.set('No se pudo cargar el plano.'),
    });
    this.api.get<MapCatalog>('/map/catalog', { layerId: id }).subscribe({ next: (c) => this.catalog.set(c), error: () => this.catalog.set(null) });
  }

  private reset(list: MapElement[]): void {
    this.elements.set(list);
    this.saved.set(JSON.stringify(elementsPayload(list)));
    this.history.clear();
    this.tick.update((t) => t + 1);
  }

  /** Guarda el estado actual en el historial antes de un cambio. */
  private record(): void {
    this.history.push(this.elements());
    this.tick.update((t) => t + 1);
  }

  private replace(key: string, fn: (e: MapElement) => MapElement): void {
    this.elements.update((list) => list.map((e) => (e.key === key ? fn(e) : e)));
  }

  // ---------- Paleta ----------

  dragStart(type: ElementType, ev: DragEvent): void {
    ev.dataTransfer?.setData('text/x-map-type', type);
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
  }

  dragOver(ev: DragEvent): void {
    if (ev.dataTransfer?.types.includes('text/x-map-type')) {
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    }
  }

  drop(ev: DragEvent): void {
    const type = ev.dataTransfer?.getData('text/x-map-type') as ElementType | undefined;
    const svg = this.svg()?.nativeElement;
    if (!type || !svg) return;
    ev.preventDefault();
    this.add(type, svgPoint(svg, ev));
  }

  /** Clic en la paleta: lo agrega en el centro de lo que se ve. */
  addVisible(type: ElementType): void {
    const st = this.stage()?.nativeElement, z = this.zoom(), c = this.canvas();
    const cx = st ? (st.scrollLeft + st.clientWidth / 2) / z : c.w / 2;
    const cy = st ? (st.scrollTop + st.clientHeight / 2) / z : c.h / 2;
    this.add(type, [Math.min(cx, c.w - 20), Math.min(cy, c.h - 20)]);
  }

  private add(type: ElementType, [x, y]: [number, number]): void {
    this.record();
    const z = type === 'boundary' ? Math.min(0, ...this.elements().map((e) => e.zIndex)) - 1 : Math.max(0, ...this.elements().map((e) => e.zIndex)) + 1;
    const fresh = newElement(type, x, y, this.step(), z);
    const el = moveTo(fresh, fresh.x, fresh.y, this.canvas(), 0); // dentro del lienzo
    this.elements.update((list) => [...list, el]);
    this.selectedKey.set(el.key);
    this.focusCanvas();
  }

  // ---------- Mover y redimensionar ----------

  pointerDown(e: MapElement, ev: PointerEvent, kind: 'move' | 'resize' = 'move'): void {
    const svg = this.svg()?.nativeElement;
    if (!svg || ev.button !== 0) return;
    ev.stopPropagation();
    ev.preventDefault();
    this.selectedKey.set(e.key);
    svg.setPointerCapture?.(ev.pointerId);
    this.drag = { kind, key: e.key, start: svgPoint(svg, ev), orig: e, before: this.elements(), moved: false };
    this.focusCanvas();
  }

  pointerMove(ev: PointerEvent): void {
    const d = this.drag, svg = this.svg()?.nativeElement;
    if (!d || !svg) return;
    const p = svgPoint(svg, ev);
    if (!d.moved && Math.hypot(p[0] - d.start[0], p[1] - d.start[1]) < 2) return;
    d.moved = true;
    if (d.kind === 'move') {
      this.replace(d.key, () => moveTo(d.orig, d.orig.x + p[0] - d.start[0], d.orig.y + p[1] - d.start[1], this.canvas(), this.step()));
    } else {
      this.replace(d.key, () => resizeTo(d.orig, ...unrotate(p, center(d.orig), d.orig.rotationDeg), this.step()));
    }
  }

  pointerUp(): void {
    const d = this.drag;
    this.drag = null;
    if (d?.moved) {
      this.history.push(d.before);
      this.tick.update((t) => t + 1);
    }
  }

  canvasDown(ev: PointerEvent): void {
    if (ev.target === ev.currentTarget || (ev.target as Element).classList?.contains('bg')) this.selectedKey.set(null);
    this.focusCanvas();
  }

  private focusCanvas(): void {
    this.svg()?.nativeElement.focus({ preventScroll: true });
  }

  // ---------- Propiedades ----------

  /** Al enfocar un campo de propiedades: un solo paso de deshacer por campo editado. */
  beginEdit(): void {
    this.record();
  }

  patch(changes: Partial<MapElement>): void {
    const k = this.selectedKey();
    if (k) this.replace(k, (e) => ({ ...e, ...changes }));
  }

  patchNumber(key: 'x' | 'y' | 'width' | 'height' | 'radius' | 'rotationDeg', v: unknown): void {
    const n = Number(v);
    if (v === '' || Number.isNaN(n)) return;
    this.patch({ [key]: key === 'rotationDeg' ? normalizeRotation(n) : Math.max(key === 'x' || key === 'y' ? -100000 : 1, n) } as Partial<MapElement>);
  }

  patchStyle(key: 'fill' | 'stroke' | 'icon' | 'fontSize', v: unknown): void {
    const s = this.selected();
    if (s) this.patch({ style: { ...s.style, [key]: v === '' || v === null ? undefined : key === 'fontSize' ? Number(v) : v } });
  }

  link(id: string): void {
    const s = this.selected(), def = this.selectedDef();
    if (!s || !def?.link) return;
    this.record();
    const item = (this.catalog()?.[LINK_SOURCES[def.link].catalog] as CatalogItem[] | undefined)?.find((i) => i.id === id);
    // La etiqueta sigue a la entidad si estaba vacía o era la de la entidad anterior.
    const prevLabel = s.entity?.label ?? null;
    const label = !s.label || s.label === prevLabel || s.label === this.codeOf(s) ? (item ? item.code ?? item.name ?? null : null) : s.label;
    this.patch({ [def.link]: id || null, entity: null, label } as Partial<MapElement>);
  }
  private codeOf(e: MapElement): string | null {
    const def = typeDef(e.elementType);
    const id = def.link ? e[def.link] : null;
    const item = def.link && id ? (this.catalog()?.[LINK_SOURCES[def.link].catalog] as CatalogItem[] | undefined)?.find((i) => i.id === id) : null;
    return item?.code ?? item?.name ?? null;
  }

  rotate(delta: number): void {
    const s = this.selected();
    if (!s) return;
    this.record();
    this.patch({ rotationDeg: normalizeRotation(s.rotationDeg + delta) });
  }

  stack(where: 'front' | 'back'): void {
    const k = this.selectedKey();
    if (!k) return;
    this.record();
    this.elements.update((list) => restack(list, k, where));
  }

  duplicateSelected(): void {
    const s = this.selected();
    if (!s) return;
    this.record();
    const copy = moveTo(duplicate(s, this.step() || 20), s.x + (this.step() || 20), s.y + (this.step() || 20), this.canvas(), 0);
    this.elements.update((list) => [...list, { ...copy, zIndex: Math.max(0, ...list.map((e) => e.zIndex)) + 1 }]);
    this.selectedKey.set(copy.key);
  }

  removeSelected(): void {
    const k = this.selectedKey();
    if (!k) return;
    this.record();
    this.elements.update((list) => list.filter((e) => e.key !== k));
    this.selectedKey.set(null);
  }

  // ---------- Agregar en bloque ----------

  addBulk(): void {
    const units = this.bulkUnits();
    if (!units.length) return;
    this.record();
    const z = Math.max(0, ...this.elements().map((e) => e.zIndex)) + 1;
    const cells = unitGrid(units, this.used(), { x0: 20, y0: 20, cols: this.bulkCols(), z });
    this.elements.update((list) => [...list, ...cells]);
    this.selectedKey.set(null);
    this.toast.success(`${cells.length} inmueble(s) agregados arriba a la izquierda: muévelos a su lugar`);
  }

  // ---------- Historial, zoom, guardar ----------

  undo(): void {
    const prev = this.history.undo(this.elements());
    if (prev) { this.elements.set(prev); this.tick.update((t) => t + 1); }
  }

  redo(): void {
    const next = this.history.redo(this.elements());
    if (next) { this.elements.set(next); this.tick.update((t) => t + 1); }
  }

  fit(): void {
    const el = this.stage()?.nativeElement;
    if (el) this.zoom.set(fitZoom(el.clientWidth - 16, this.canvas().w));
  }
  zoomBy(dir: 1 | -1): void { this.zoom.update((z) => nextZoom(z, dir)); }

  keydown(ev: KeyboardEvent): void {
    const ctrl = ev.ctrlKey || ev.metaKey;
    if (ctrl && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? this.redo() : this.undo(); return; }
    if (ctrl && ev.key.toLowerCase() === 'y') { ev.preventDefault(); this.redo(); return; }
    if (ctrl && ev.key.toLowerCase() === 's') { ev.preventDefault(); this.save(); return; }
    const s = this.selected();
    if (!s) return;
    if (ctrl && ev.key.toLowerCase() === 'd') { ev.preventDefault(); this.duplicateSelected(); return; }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); this.removeSelected(); return; }
    if (ev.key === 'Escape') { this.selectedKey.set(null); return; }
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dir = arrows[ev.key];
    if (dir) {
      ev.preventDefault();
      const d = (ev.shiftKey ? 10 : 1) * Math.max(1, this.step() || 1);
      this.record();
      this.replace(s.key, (e) => moveTo(e, e.x + dir[0] * d, e.y + dir[1] * d, this.canvas(), 0));
    }
  }

  save(): void {
    const l = this.layer();
    if (!l || this.saving() || !this.dirty()) return;
    this.saving.set(true);
    this.api.put<any>(`/map/layers/${l.id}/elements`, elementsPayload(this.elements())).subscribe({
      next: (res) => {
        this.saving.set(false);
        const key = this.selected();
        const list = (res.elements ?? []).map(fromApi);
        this.reset(list);
        // Conserva la selección si el elemento ya existía
        this.selectedKey.set(key?.id && list.some((e: MapElement) => e.key === key.id) ? key.id : null);
        this.toast.success('Plano guardado');
      },
      error: (e) => {
        this.saving.set(false);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
