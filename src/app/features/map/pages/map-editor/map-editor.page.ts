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
import {
  Camera, fitCamera, formatArea, formatLength, panBy, rulerLabel, rulerStep, svgPoint, ticks, viewBox, wheelFactor, zoomAt,
} from '../../map-dom';
import {
  CatalogItem, ELEMENT_TYPES, ElementType, History, LINK_KEYS, LINK_SOURCES, LinkKey, MapCatalog, MapElement, MapLayer, PALETTE_GROUPS, Pt,
  absPoints, areaOf, bakeRotation, bounds, catalogLabel, center, duplicate, elementsPayload, fromApi, insertVertex, isPoly, midpoints, moveTo,
  moveVertex, normalizeRotation, paletteItem, removeVertex, resizeTo, restack, sortByZ, toPolygon, typeDef, unitGrid, unrotate,
} from '../../map.models';

interface Drag {
  kind: 'move' | 'resize' | 'vertex';
  key: string;
  /** Vértice que se arrastra (kind = vertex). */
  index?: number;
  start: [number, number];
  orig: MapElement;
  before: MapElement[];
  moved: boolean;
  /** Ya cambió algo al empezar (se agregó un vértice o se aplicó el giro): va al historial aunque no se mueva. */
  changed?: boolean;
}

interface Pan { x: number; y: number; from: Camera }

/** Ancho de las reglas en píxeles de pantalla. */
const RULER = 22;

/**
 * Constructor visual del plano (/admin/propiedades/mapa/:id/disenar): se arrastran elementos de la paleta al lienzo, se
 * mueven, redimensionan y rotan, y cada uno se enlaza a la entidad real que representa. Se guarda todo de una vez.
 * Teclado (con el lienzo enfocado): flechas mueven (Mayús = ×10), Supr borra, Ctrl+Z / Ctrl+Y, Ctrl+D duplica, Esc suelta.
 * Navegación: rueda = zoom hacia el cursor; clic derecho (o central) sostenido = mover la vista. Las reglas miden en metros
 * cuando el plano tiene escala (metersPerUnit).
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
  readonly camera = signal<Camera>({ x: 0, y: 0, zoom: 1 });
  /** Tamaño del visor en píxeles (lo mide un ResizeObserver). */
  readonly screen = signal({ w: 800, h: 600 });
  /** Posición del cursor sobre el lienzo (para la lectura de coordenadas). */
  readonly cursor = signal<Pt | null>(null);
  readonly panning = signal(false);
  readonly grid = signal(10);
  readonly snapOn = signal(true);
  readonly saving = signal(false);
  private readonly saved = signal('');
  private readonly history = new History<MapElement[]>();
  /** Fuerza a recalcular canUndo/canRedo (el historial no es una señal). */
  private readonly tick = signal(0);
  private drag: Drag | null = null;
  private pan: Pan | null = null;
  private resizeObs: ResizeObserver | null = null;
  private fitted = false;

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
  readonly zoom = computed(() => this.camera().zoom);
  readonly viewBox = computed(() => viewBox(this.camera(), this.screen()));
  /** Una unidad de pantalla en unidades del lienzo (para que manijas, reglas y líneas no cambien de tamaño con el zoom). */
  readonly px = computed(() => 1 / this.camera().zoom);
  readonly mpu = computed(() => this.layer()?.metersPerUnit ?? null);
  readonly unit = computed(() => (this.mpu() ? 'm' : 'u'));
  /** Rectángulo visible del lienzo. */
  readonly view = computed(() => { const c = this.camera(), s = this.screen(); return { x: c.x, y: c.y, w: s.w / c.zoom, h: s.h / c.zoom }; });
  /** Reglas y cuadrícula: líneas mayores cada `major` (redondo en metros) y menores cada paso de ajuste (si caben). */
  readonly rulers = computed(() => {
    const v = this.view(), px = this.px(), major = rulerStep(this.zoom(), this.mpu()), mpu = this.mpu();
    const minorBase = this.snapOn() ? this.grid() : major / 5;
    const minor = minorBase / px >= 7 ? minorBase : 0;
    const band = RULER * px;
    return {
      major, minor, band, px,
      xs: ticks(v.x + band, v.x + v.w, major).map((u) => ({ u, label: rulerLabel(u, mpu) })),
      ys: ticks(v.y + band, v.y + v.h, major).map((u) => ({ u, label: rulerLabel(u, mpu) })),
    };
  });
  readonly cursorText = computed(() => {
    const c = this.cursor();
    return c ? `X ${formatLength(c[0], this.mpu())} · Y ${formatLength(c[1], this.mpu())}` : '';
  });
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
  /** Manija de tamaño (esquina inferior derecha de la caja), de tamaño fijo en pantalla. */
  readonly handle = computed(() => {
    const s = this.selected();
    if (!s || s.geometryType === 'point') return null;
    const b = bounds(s), [cx, cy] = center(s), size = 12 * this.px();
    return { x: b.x + b.w - size / 2, y: b.y + b.h - size / 2, size, transform: s.rotationDeg ? `rotate(${s.rotationDeg} ${cx} ${cy})` : null };
  });
  /** Vértices (para deformar) y puntos medios de cada lado (para agregar un vértice) del polígono o la línea seleccionada. */
  readonly vertices = computed(() => {
    const s = this.selected();
    if (!s || !isPoly(s)) return null;
    const [cx, cy] = center(s);
    return { points: absPoints(s), mids: midpoints(s), r: 6 * this.px(), transform: s.rotationDeg ? `rotate(${s.rotationDeg} ${cx} ${cy})` : null };
  });
  /** Medidas del seleccionado en metros (o unidades). */
  readonly measures = computed(() => {
    const s = this.selected();
    if (!s || s.geometryType === 'point') return null;
    const b = bounds(s), mpu = this.mpu(), area = areaOf(s);
    if (s.geometryType === 'circle') return [`Diámetro ${formatLength(b.w, mpu)}`, ...(s.style.shape === 'tree' ? [] : [`Área ${formatArea(area ?? 0, mpu)}`])];
    if (s.geometryType === 'polyline') {
      const pts = absPoints(s);
      const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      return [`Largo ${formatLength(len, mpu)}`];
    }
    return [`${formatLength(b.w, mpu)} × ${formatLength(b.h, mpu)}`, ...(area !== null ? [`Área ${formatArea(area, mpu)}`] : [])];
  });
  /** Posición y tamaño en la unidad de la regla (metros con escala). */
  readonly geom = computed(() => {
    const s = this.selected();
    if (!s) return null;
    const b = bounds(s), k = this.mpu() ?? 1, r = (v: number) => Math.round(v * k * 100) / 100;
    return { x: r(s.x), y: r(s.y), w: r(b.w), h: r(b.h), r: r(s.radius ?? 0) };
  });
  /** "Usar como": qué representa la figura (los textos no cambian de tipo). */
  readonly typeOptions = ELEMENT_TYPES.filter((d) => d.type !== 'label');
  readonly linkLabel = (k: LinkKey) => LINK_SOURCES[k].label;
  readonly r2 = (v: number) => Math.round(v * 100) / 100;
  /** <input type=color> solo acepta #rrggbb ('none' u otros formatos se muestran en gris). */
  readonly colorValue = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : '#9ca3af');

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
    // El visor aparece cuando carga el plano: se mide y, la primera vez, se encuadra el lienzo completo.
    effect(() => {
      const el = this.stage()?.nativeElement;
      if (!el || this.resizeObs || typeof ResizeObserver === 'undefined') return;
      this.resizeObs = new ResizeObserver(() => {
        this.screen.set({ w: Math.max(100, el.clientWidth), h: Math.max(100, el.clientHeight) });
        if (!this.fitted && this.layer()) { this.fitted = true; this.fit(); }
      });
      this.resizeObs.observe(el);
    });
  }

  ngOnDestroy(): void {
    const u = this.bgUrl();
    if (u) URL.revokeObjectURL(u);
    this.resizeObs?.disconnect();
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
        const mpu = Number(l.metersPerUnit);
        const layer: MapLayer = { ...l, canvasWidth: Number(l.canvasWidth), canvasHeight: Number(l.canvasHeight), metersPerUnit: mpu > 0 ? mpu : null, elements: [] };
        this.layer.set(layer);
        this.reset((l.elements ?? []).map(fromApi));
        if (l.backgroundFileId) {
          this.api.blob(`/map/layers/${id}/background`).subscribe({ next: (res) => this.bgUrl.set(URL.createObjectURL(res.body ?? new Blob())) });
        }
        if (this.resizeObs) queueMicrotask(() => this.fit());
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

  dragStart(id: string, ev: DragEvent): void {
    ev.dataTransfer?.setData('text/x-map-type', id);
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
  }

  dragOver(ev: DragEvent): void {
    if (ev.dataTransfer?.types.includes('text/x-map-type')) {
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    }
  }

  drop(ev: DragEvent): void {
    const id = ev.dataTransfer?.getData('text/x-map-type');
    const svg = this.svg()?.nativeElement;
    if (!id || !svg) return;
    ev.preventDefault();
    this.add(id, svgPoint(svg, ev));
  }

  /** Clic en la paleta: lo agrega en el centro de lo que se ve. */
  addVisible(id: string): void {
    const v = this.view(), c = this.canvas();
    const cx = Math.min(Math.max(v.x + v.w / 2, 20), c.w - 20), cy = Math.min(Math.max(v.y + v.h / 2, 20), c.h - 20);
    this.add(id, [cx, cy]);
  }

  private add(id: string, [x, y]: [number, number]): void {
    const item = paletteItem(id);
    if (!item) return;
    this.record();
    const z = id === 'boundary' ? Math.min(0, ...this.elements().map((e) => e.zIndex)) - 1 : Math.max(0, ...this.elements().map((e) => e.zIndex)) + 1;
    const fresh = item.create(x, y, this.step(), z);
    const el = moveTo(fresh, fresh.x, fresh.y, this.canvas(), 0); // dentro del lienzo
    this.elements.update((list) => [...list, el]);
    this.selectedKey.set(el.key);
    this.focusCanvas();
  }

  // ---------- Mover y redimensionar ----------

  /** Botón izquierdo sobre un elemento o manija: mover, redimensionar o arrastrar un vértice. Los demás botones mueven la vista. */
  pointerDown(e: MapElement, ev: PointerEvent, kind: Drag['kind'] = 'move', index?: number): void {
    const svg = this.svg()?.nativeElement;
    if (!svg || ev.button !== 0) return;
    ev.stopPropagation();
    ev.preventDefault();
    this.selectedKey.set(e.key);
    svg.setPointerCapture?.(ev.pointerId);
    const before = this.elements();
    let orig = e, changed = false;
    if (kind === 'vertex' && e.rotationDeg) {
      // Se aplica el giro a los vértices para editarlos donde se ven
      orig = bakeRotation(e);
      this.replace(e.key, () => orig);
      changed = true;
    }
    this.drag = { kind, key: e.key, index, start: svgPoint(svg, ev), orig, before, moved: false, changed };
    this.focusCanvas();
  }

  /** Clic en el punto medio de un lado: agrega ahí un vértice y empieza a arrastrarlo. */
  midpointDown(e: MapElement, side: number, ev: PointerEvent): void {
    if (ev.button !== 0) return;
    const before = this.elements();
    const next = insertVertex(bakeRotation(e), side);
    this.replace(e.key, () => next);
    this.pointerDown(next, ev, 'vertex', side + 1);
    if (this.drag) { this.drag.before = before; this.drag.changed = true; }
  }

  /** Doble clic en un vértice: lo quita. */
  vertexRemove(e: MapElement, i: number, ev: MouseEvent): void {
    ev.stopPropagation();
    const next = removeVertex(bakeRotation(e), i);
    if (next === e) return;
    this.record();
    this.replace(e.key, () => next);
  }

  pointerMove(ev: PointerEvent): void {
    const svg = this.svg()?.nativeElement;
    if (!svg) return;
    if (this.pan) {
      this.camera.set(panBy(this.pan.from, ev.clientX - this.pan.x, ev.clientY - this.pan.y));
      return;
    }
    const p = svgPoint(svg, ev);
    this.cursor.set(p);
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(p[0] - d.start[0], p[1] - d.start[1]) < 2 * this.px()) return;
    d.moved = true;
    if (d.kind === 'move') {
      this.replace(d.key, () => moveTo(d.orig, d.orig.x + p[0] - d.start[0], d.orig.y + p[1] - d.start[1], this.canvas(), this.step()));
    } else if (d.kind === 'vertex') {
      this.replace(d.key, () => moveVertex(d.orig, d.index!, p, this.step()));
    } else {
      this.replace(d.key, () => resizeTo(d.orig, ...unrotate(p, center(d.orig), d.orig.rotationDeg), this.step()));
    }
  }

  pointerUp(): void {
    if (this.pan) { this.pan = null; this.panning.set(false); return; }
    const d = this.drag;
    this.drag = null;
    if (d?.moved || d?.changed) {
      this.history.push(d.before);
      this.tick.update((t) => t + 1);
    }
  }

  canvasDown(ev: PointerEvent): void {
    // Clic derecho o central sostenido: mover la vista (también sobre un elemento)
    if (ev.button === 1 || ev.button === 2) {
      ev.preventDefault();
      this.pan = { x: ev.clientX, y: ev.clientY, from: this.camera() };
      this.panning.set(true);
      this.svg()?.nativeElement.setPointerCapture?.(ev.pointerId);
      return;
    }
    if (ev.target === ev.currentTarget || (ev.target as Element).classList?.contains('bg')) this.selectedKey.set(null);
    this.focusCanvas();
  }

  /** Rueda: zoom hacia el punto del cursor. */
  wheel(ev: WheelEvent): void {
    const svg = this.svg()?.nativeElement;
    if (!svg) return;
    ev.preventDefault();
    this.camera.update((c) => zoomAt(c, wheelFactor(ev.deltaY, ev.deltaMode), svgPoint(svg, ev)));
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

  patchNumber(key: 'rotationDeg', v: unknown): void {
    const n = Number(v);
    if (v === '' || Number.isNaN(n)) return;
    this.patch({ [key]: normalizeRotation(n) } as Partial<MapElement>);
  }

  /** Posición y tamaño escritos en la unidad de la regla (metros con escala). */
  patchGeom(key: 'x' | 'y' | 'w' | 'h' | 'r', v: unknown): void {
    const s = this.selected(), n = Number(v);
    if (!s || v === '' || v === null || Number.isNaN(n)) return;
    const u = n / (this.mpu() ?? 1);
    if (key === 'x' || key === 'y') { this.patch({ [key]: u }); return; }
    const size = Math.max(1, u);
    if (key === 'r') { this.patch({ radius: size }); return; }
    if (s.geometryType === 'rect') { this.patch(key === 'w' ? { width: size } : { height: size }); return; }
    if (isPoly(s)) {
      const b = bounds(s);
      this.replace(s.key, (e) => resizeTo(e, key === 'w' ? b.x + size : b.x + b.w, key === 'h' ? b.y + size : b.y + b.h, 0));
    }
  }

  /** Rectángulo → polígono: cada esquina se puede arrastrar por separado. */
  makeEditable(): void {
    const s = this.selected();
    if (!s || s.geometryType !== 'rect') return;
    this.record();
    this.replace(s.key, toPolygon);
  }

  /** Cambia lo que representa la figura (p. ej. un triángulo que es una zona verde). Suelta el enlace anterior. */
  changeType(type: ElementType): void {
    const s = this.selected();
    if (!s || s.elementType === type) return;
    this.record();
    const links = Object.fromEntries(LINK_KEYS.map((k) => [k, null]));
    this.patch({ ...links, elementType: type, entity: null, isClickable: typeDef(type).link ? true : s.isClickable } as Partial<MapElement>);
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

  /** Encuadra todo el lienzo. */
  fit(): void {
    this.camera.set(fitCamera(this.canvas(), this.screen()));
  }
  /** Botones de zoom: hacia el centro de lo que se ve. */
  zoomBy(dir: 1 | -1): void {
    const v = this.view();
    this.camera.update((c) => zoomAt(c, dir > 0 ? 1.25 : 0.8, [v.x + v.w / 2, v.y + v.h / 2]));
  }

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
