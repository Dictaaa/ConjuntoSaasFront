import { OCCUPANCY_STATUSES } from '../../shared/catalogs/labels';
import { StatusTone } from '../../shared/ui/status-badge/status-catalog';

/**
 * Mapa interactivo del conjunto (backend: /map · map.service.js). Un plano (capa) es un lienzo de canvasWidth × canvasHeight
 * unidades con elementos: torres, inmuebles, zonas comunes, porterías, vías… Cada elemento puede enlazar una entidad real
 * para mostrar su estado y llevar a su ficha. Todo lo que cambia por tipo de elemento sale de ELEMENT_TYPES.
 */

export type ElementType = 'boundary' | 'building' | 'floor_plan' | 'unit' | 'parking_space' | 'common_area' | 'access_point' | 'asset' | 'road' | 'green_area' | 'label' | 'other';
export type GeometryType = 'rect' | 'circle' | 'point' | 'polygon' | 'polyline';
export type LinkKey = 'unitId' | 'buildingId' | 'commonAreaId' | 'parkingSpaceId' | 'accessPointId' | 'assetId';
export const LINK_KEYS: LinkKey[] = ['unitId', 'buildingId', 'commonAreaId', 'parkingSpaceId', 'accessPointId', 'assetId'];

export interface MapStyle {
  fill?: string;
  stroke?: string;
  icon?: string;
  opacity?: number;
  fontSize?: number;
}

export interface MapElement {
  id?: string;
  /** Identificador local mientras se edita (los nuevos aún no tienen id). */
  key: string;
  elementType: ElementType;
  geometryType: GeometryType;
  unitId?: string | null;
  buildingId?: string | null;
  commonAreaId?: string | null;
  parkingSpaceId?: string | null;
  accessPointId?: string | null;
  assetId?: string | null;
  label: string | null;
  x: number;
  y: number;
  width: number | null;
  height: number | null;
  radius: number | null;
  rotationDeg: number;
  geometry?: { points: [number, number][] } | null;
  zIndex: number;
  style: MapStyle;
  isVisible: boolean;
  isClickable: boolean;
  /** Solo lectura: lo que representa y su estado (lo agrega el backend). */
  linkType?: LinkKey | null;
  entity?: any;
}

export interface MapLayer {
  id: string;
  name: string;
  layerType: string;
  buildingId: string | null;
  floorId: string | null;
  backgroundFileId: string | null;
  canvasWidth: number;
  canvasHeight: number;
  isActive: boolean;
  canEdit?: boolean;
  building?: { id: string; code: string; name: string } | null;
  floor?: { id: string; levelNumber: number; name: string | null } | null;
  elements: MapElement[];
}

export interface CatalogItem { id: string; code?: string; name?: string; buildingId?: string | null; floorId?: string | null; buildingCode?: string | null }
export interface MapCatalog {
  units: CatalogItem[];
  buildings: CatalogItem[];
  commonAreas: CatalogItem[];
  parkingSpaces: CatalogItem[];
  accessPoints: CatalogItem[];
  assets: CatalogItem[];
  placed: { unitIds: string[]; parkingSpaceIds: string[] };
}

export const LAYER_TYPES: Record<string, string> = {
  site: 'Plano general', building: 'Torre o bloque', floor: 'Piso', parking: 'Parqueaderos', amenities: 'Zonas comunes',
};

/** Configuración de cada tipo de elemento: paleta, tamaño inicial, colores y qué entidad puede enlazar. */
export interface ElementTypeDef {
  type: ElementType;
  label: string;
  icon: string;
  group: 'Estructura' | 'Inmuebles' | 'Servicios' | 'Exterior';
  geometry: 'rect' | 'circle' | 'point';
  size: [number, number];
  fill: string;
  stroke: string;
  link?: LinkKey;
  /** Elemento de solo contorno (lindero). */
  outline?: boolean;
  hint?: string;
}

export const ELEMENT_TYPES: ElementTypeDef[] = [
  { type: 'boundary', label: 'Lindero', icon: 'crop_free', group: 'Estructura', geometry: 'rect', size: [600, 400], fill: 'none', stroke: '#4b5563', outline: true, hint: 'Límite del conjunto' },
  { type: 'building', label: 'Torre o bloque', icon: 'apartment', group: 'Estructura', geometry: 'rect', size: [160, 100], fill: '#d9d4c7', stroke: '#8a7f6a', link: 'buildingId' },
  { type: 'floor_plan', label: 'Contorno de piso', icon: 'layers', group: 'Estructura', geometry: 'rect', size: [400, 260], fill: '#f5f3ee', stroke: '#8a7f6a' },
  { type: 'unit', label: 'Inmueble', icon: 'home', group: 'Inmuebles', geometry: 'rect', size: [60, 45], fill: '#e7efe9', stroke: '#5b8a72', link: 'unitId' },
  { type: 'parking_space', label: 'Parqueadero', icon: 'local_parking', group: 'Inmuebles', geometry: 'rect', size: [26, 50], fill: '#e5e7eb', stroke: '#6b7280', link: 'parkingSpaceId' },
  { type: 'access_point', label: 'Entrada o portería', icon: 'door_front', group: 'Servicios', geometry: 'circle', size: [18, 18], fill: '#f59e0b', stroke: '#b45309', link: 'accessPointId' },
  { type: 'common_area', label: 'Zona común', icon: 'pool', group: 'Servicios', geometry: 'rect', size: [120, 80], fill: '#dbeafe', stroke: '#3b82f6', link: 'commonAreaId' },
  { type: 'asset', label: 'Equipo', icon: 'build', group: 'Servicios', geometry: 'circle', size: [12, 12], fill: '#ede9fe', stroke: '#7c3aed', link: 'assetId', hint: 'Ascensor, bomba, planta…' },
  { type: 'road', label: 'Vía', icon: 'road', group: 'Exterior', geometry: 'rect', size: [300, 30], fill: '#9ca3af', stroke: '#6b7280' },
  { type: 'green_area', label: 'Zona verde', icon: 'park', group: 'Exterior', geometry: 'rect', size: [150, 100], fill: '#bbf7d0', stroke: '#16a34a' },
  { type: 'label', label: 'Texto', icon: 'title', group: 'Exterior', geometry: 'point', size: [0, 0], fill: '#1f2937', stroke: 'none' },
  { type: 'other', label: 'Otro', icon: 'category', group: 'Exterior', geometry: 'rect', size: [80, 60], fill: '#f3f4f6', stroke: '#9ca3af' },
];
export const typeDef = (t: ElementType | string): ElementTypeDef => ELEMENT_TYPES.find((d) => d.type === t) ?? ELEMENT_TYPES[ELEMENT_TYPES.length - 1];
export const PALETTE_GROUPS = ['Estructura', 'Inmuebles', 'Servicios', 'Exterior'].map((g) => ({ group: g, items: ELEMENT_TYPES.filter((d) => d.group === g) }));

/** Entidad enlazada en el catálogo del editor. */
export const LINK_SOURCES: Record<LinkKey, { catalog: keyof Omit<MapCatalog, 'placed'>; label: string }> = {
  unitId: { catalog: 'units', label: 'Inmueble' },
  buildingId: { catalog: 'buildings', label: 'Torre' },
  commonAreaId: { catalog: 'commonAreas', label: 'Zona común' },
  parkingSpaceId: { catalog: 'parkingSpaces', label: 'Parqueadero' },
  accessPointId: { catalog: 'accessPoints', label: 'Portería o acceso' },
  assetId: { catalog: 'assets', label: 'Equipo' },
};
export const catalogLabel = (i: CatalogItem) => (i.name && i.code && i.name !== i.code ? `${i.name} (${i.code})` : i.name || (i.buildingCode ? `${i.buildingCode} · ${i.code}` : i.code) || '—');

// ------------------------------------------------------------------------------------------------
// Geometría
// ------------------------------------------------------------------------------------------------

let seq = 0;
export const localKey = () => `n${Date.now().toString(36)}${(seq++).toString(36)}`;
const num = (v: unknown, d = 0) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
const round = (v: number) => Math.round(v * 100) / 100;

export const snap = (v: number, grid: number) => (grid > 0 ? Math.round(v / grid) * grid : round(v));

/** Elemento que llega del backend → elemento del editor (números, clave local, estilo). */
export function fromApi(e: any): MapElement {
  return {
    ...e,
    key: e.id ?? localKey(),
    x: num(e.x), y: num(e.y),
    width: e.width === null || e.width === undefined ? null : num(e.width),
    height: e.height === null || e.height === undefined ? null : num(e.height),
    radius: e.radius === null || e.radius === undefined ? null : num(e.radius),
    rotationDeg: num(e.rotationDeg), zIndex: num(e.zIndex),
    style: e.style ?? {}, label: e.label ?? null,
    isVisible: e.isVisible !== false, isClickable: e.isClickable !== false,
  };
}

/** Nuevo elemento del tipo, centrado en (cx, cy). */
export function newElement(type: ElementType, cx: number, cy: number, grid = 0, z = 0): MapElement {
  const d = typeDef(type);
  const [w, h] = d.size;
  const base = { key: localKey(), elementType: type, label: type === 'label' ? 'Texto' : null, rotationDeg: 0, zIndex: z, style: {}, isVisible: true, isClickable: type !== 'label' && type !== 'boundary' };
  if (d.geometry === 'circle') return { ...base, geometryType: 'circle', x: snap(cx, grid), y: snap(cy, grid), width: null, height: null, radius: w };
  if (d.geometry === 'point') return { ...base, geometryType: 'point', x: snap(cx, grid), y: snap(cy, grid), width: null, height: null, radius: null };
  return { ...base, geometryType: 'rect', x: snap(cx - w / 2, grid), y: snap(cy - h / 2, grid), width: w, height: h, radius: null };
}

/** Centro del elemento (para rotar y para ubicar la etiqueta). */
export function center(e: MapElement): [number, number] {
  if (e.geometryType === 'rect') return [e.x + num(e.width) / 2, e.y + num(e.height) / 2];
  if ((e.geometryType === 'polygon' || e.geometryType === 'polyline') && e.geometry?.points?.length) {
    const pts = e.geometry.points;
    return [e.x + pts.reduce((a, p) => a + p[0], 0) / pts.length, e.y + pts.reduce((a, p) => a + p[1], 0) / pts.length];
  }
  return [e.x, e.y];
}

/** Caja que ocupa el elemento (sin rotación). */
export function bounds(e: MapElement): { x: number; y: number; w: number; h: number } {
  if (e.geometryType === 'rect') return { x: e.x, y: e.y, w: num(e.width), h: num(e.height) };
  if (e.geometryType === 'circle') { const r = num(e.radius); return { x: e.x - r, y: e.y - r, w: r * 2, h: r * 2 }; }
  if (e.geometry?.points?.length) {
    const xs = e.geometry.points.map((p) => p[0] + e.x), ys = e.geometry.points.map((p) => p[1] + e.y);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  return { x: e.x - 20, y: e.y - 8, w: 40, h: 16 };
}

/** Mueve el elemento a (x, y) sin salirse del lienzo. */
export function moveTo(e: MapElement, x: number, y: number, canvas: { w: number; h: number }, grid = 0): MapElement {
  const b = bounds(e);
  const dx = snap(x, grid) - e.x, dy = snap(y, grid) - e.y;
  const nx = Math.min(Math.max(b.x + dx, 0), Math.max(canvas.w - b.w, 0)) - b.x + e.x;
  const ny = Math.min(Math.max(b.y + dy, 0), Math.max(canvas.h - b.h, 0)) - b.y + e.y;
  return { ...e, x: round(nx), y: round(ny) };
}

/** Cambia el tamaño desde la esquina inferior derecha (rect) o el radio (círculo). Mínimo 4 unidades. */
export function resizeTo(e: MapElement, px: number, py: number, grid = 0): MapElement {
  if (e.geometryType === 'rect') return { ...e, width: Math.max(4, snap(px - e.x, grid)), height: Math.max(4, snap(py - e.y, grid)) };
  if (e.geometryType === 'circle') return { ...e, radius: Math.max(4, round(Math.hypot(px - e.x, py - e.y))) };
  return e;
}

/** Punto en el sistema sin rotar del elemento (para redimensionar uno rotado). */
export function unrotate([px, py]: [number, number], [cx, cy]: [number, number], deg: number): [number, number] {
  if (!deg) return [px, py];
  const a = (-deg * Math.PI) / 180, dx = px - cx, dy = py - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}

export const normalizeRotation = (deg: number) => { const r = ((Math.round(deg) % 360) + 360) % 360; return r > 180 ? r - 360 : r; };

/** Copia desplazada, sin la entidad enlazada (un inmueble no puede estar dos veces). */
export function duplicate(e: MapElement, offset = 20): MapElement {
  const { id, entity, linkType, ...rest } = e;
  const out: MapElement = { ...rest, key: localKey(), x: e.x + offset, y: e.y + offset };
  for (const k of LINK_KEYS) out[k] = null;
  return out;
}

/** Al frente / al fondo: z por encima o por debajo de todos. */
export function restack(list: MapElement[], key: string, where: 'front' | 'back'): MapElement[] {
  const zs = list.map((e) => e.zIndex);
  const z = where === 'front' ? Math.max(0, ...zs) + 1 : Math.min(0, ...zs) - 1;
  return list.map((e) => (e.key === key ? { ...e, zIndex: z } : e));
}
export const sortByZ = (list: MapElement[]) => [...list].sort((a, b) => a.zIndex - b.zIndex);

/**
 * "Agregar en bloque": celdas para los inmuebles en filas de `cols`, desde (x0, y0). Los que ya están en el plano se
 * omiten. Devuelve los elementos nuevos.
 */
export function unitGrid(units: CatalogItem[], placed: Set<string>, opts: { x0: number; y0: number; cols: number; w?: number; h?: number; gap?: number; z?: number }): MapElement[] {
  const d = typeDef('unit');
  const w = opts.w ?? d.size[0], h = opts.h ?? d.size[1], gap = opts.gap ?? 8, cols = Math.max(1, opts.cols);
  return units.filter((u) => !placed.has(u.id)).map((u, i) => ({
    ...newElement('unit', 0, 0, 0, opts.z ?? 0),
    unitId: u.id, label: u.code ?? null,
    x: opts.x0 + (i % cols) * (w + gap), y: opts.y0 + Math.floor(i / cols) * (h + gap), width: w, height: h,
  }));
}

/** Cuerpo de PUT /map/layers/:id/elements. */
export function elementsPayload(list: MapElement[]) {
  return {
    elements: list.map((e) => {
      const out: Record<string, unknown> = {
        elementType: e.elementType, geometryType: e.geometryType, label: e.label?.trim() || null,
        x: round(e.x), y: round(e.y), width: e.width, height: e.height, radius: e.radius, rotationDeg: normalizeRotation(e.rotationDeg),
        zIndex: Math.round(e.zIndex), style: cleanStyle(e.style), isVisible: e.isVisible, isClickable: e.isClickable,
        geometry: e.geometry ?? null,
      };
      if (e.id) out['id'] = e.id;
      for (const k of LINK_KEYS) out[k] = e[k] || null;
      return out;
    }),
  };
}
const cleanStyle = (s: MapStyle) => Object.fromEntries(Object.entries(s ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// ------------------------------------------------------------------------------------------------
// Historial (deshacer / rehacer)
// ------------------------------------------------------------------------------------------------

export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  constructor(private readonly limit = 100) {}
  /** Guarda el estado ANTES de un cambio. */
  push(state: T): void {
    this.past.push(state);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }
  undo(current: T): T | null {
    const prev = this.past.pop();
    if (prev === undefined) return null;
    this.future.push(current);
    return prev;
  }
  redo(current: T): T | null {
    const next = this.future.pop();
    if (next === undefined) return null;
    this.past.push(current);
    return next;
  }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  clear(): void { this.past = []; this.future = []; }
}

// ------------------------------------------------------------------------------------------------
// Vista de estado (colores y leyenda)
// ------------------------------------------------------------------------------------------------

export type ViewMode = 'occupancy' | 'arrears' | 'mine';
export const VIEW_MODES: Record<ViewMode, string> = { occupancy: 'Ocupación', arrears: 'Cartera', mine: 'Mis viviendas' };

const TONE_FILL: Record<StatusTone, string> = { success: '#bbf7d0', info: '#bfdbfe', warning: '#fde68a', danger: '#fecaca', neutral: '#e5e7eb' };
const OCCUPANCY_TONE: Record<string, StatusTone> = {
  owner_occupied: 'success', rented: 'info', vacant: 'warning', for_sale: 'warning', for_rent: 'warning', under_renovation: 'neutral', unavailable: 'neutral',
};

export interface LegendItem { label: string; fill: string }
export function legend(mode: ViewMode): LegendItem[] {
  if (mode === 'arrears') return [{ label: 'Al día', fill: TONE_FILL.success }, { label: 'Con saldo', fill: TONE_FILL.warning }, { label: 'En mora', fill: TONE_FILL.danger }, { label: 'Sin dato', fill: TONE_FILL.neutral }];
  if (mode === 'mine') return [{ label: 'Mi vivienda', fill: '#86efac' }, { label: 'Otras', fill: '#f3f4f6' }];
  const seen = new Map<string, string>();
  for (const [k, label] of Object.entries(OCCUPANCY_STATUSES)) seen.set(label, TONE_FILL[OCCUPANCY_TONE[k] ?? 'neutral']);
  return [...seen].map(([label, fill]) => ({ label, fill }));
}

/** Color de relleno en la vista: los inmuebles según el modo; el resto con su color propio o el del tipo. */
export function viewFill(e: MapElement, mode: ViewMode): string {
  const own = e.style?.fill || typeDef(e.elementType).fill;
  if (e.elementType !== 'unit' || !e.entity) {
    if (e.elementType === 'common_area' && e.entity?.inUse) return TONE_FILL.info;
    if (e.elementType === 'common_area' && e.entity && e.entity.status && e.entity.status !== 'available') return TONE_FILL.neutral;
    return own;
  }
  if (mode === 'mine') return e.entity.mine ? '#86efac' : '#f3f4f6';
  if (mode === 'arrears') {
    if (e.entity.overdue === undefined) return TONE_FILL.neutral;
    return e.entity.overdue > 0 ? TONE_FILL.danger : e.entity.balance > 0 ? TONE_FILL.warning : TONE_FILL.success;
  }
  return TONE_FILL[OCCUPANCY_TONE[e.entity.occupancyStatus] ?? 'neutral'];
}

/** Texto que se muestra dentro del elemento: su etiqueta o la de lo que representa. */
export const displayLabel = (e: MapElement) => e.label || e.entity?.label || (e.elementType === 'label' ? 'Texto' : '');

/** Ficha a la que lleva el elemento (null si no enlaza nada o el área no tiene esa ficha). */
export function entityLink(e: MapElement, area: 'admin' | 'portal'): { link: unknown[]; queryParams?: Record<string, string>; label: string } | null {
  if (area === 'portal') {
    if (e.commonAreaId && e.entity?.requiresReservation) return { link: ['/portal/reservas/nuevo'], queryParams: { commonAreaId: e.commonAreaId }, label: 'Reservar' };
    if (e.unitId && e.entity?.mine) return { link: ['/portal/mi-vivienda'], label: 'Ver mi vivienda' };
    return null;
  }
  if (e.unitId) return { link: ['/admin/propiedades', e.unitId], label: 'Ver inmueble' };
  if (e.buildingId) return { link: ['/admin/propiedades/torres', e.buildingId], label: 'Ver torre' };
  if (e.commonAreaId) return { link: ['/admin/zonas-comunes', e.commonAreaId], label: 'Ver zona común' };
  if (e.accessPointId) return { link: ['/admin/porteria/puntos', e.accessPointId], label: 'Ver punto de acceso' };
  if (e.assetId) return { link: ['/admin/mantenimiento/equipos', e.assetId], label: 'Ver equipo' };
  return null;
}

/** Líneas de la ficha rápida del elemento en la vista. */
export function entityFacts(e: MapElement, staff: boolean): string[] {
  const x = e.entity;
  if (!x) return [];
  if (e.unitId) {
    const out = [OCCUPANCY_STATUSES[x.occupancyStatus] ?? 'Ocupación sin definir'];
    if (staff && x.overdue !== undefined) out.push(x.overdue > 0 ? 'En mora' : x.balance > 0 ? 'Con saldo pendiente' : 'Al día');
    if (x.mine) out.push('Es tu vivienda');
    return out;
  }
  if (e.commonAreaId) return [x.inUse ? 'En uso ahora (reservada)' : x.status === 'available' ? 'Disponible' : 'No disponible', ...(x.requiresReservation ? ['Requiere reserva'] : [])];
  if (e.accessPointId) return [x.isActive === false ? 'Inactivo' : 'Activo'];
  if (e.assetId) return [x.openOrders ? `${x.openOrders} orden(es) de trabajo abiertas` : 'Sin órdenes abiertas'];
  return [];
}
