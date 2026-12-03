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

/** Variante de dibujo sobre la geometría: elipse (sobre un rect) o árbol (sobre un círculo). */
export type ShapeKind = 'ellipse' | 'tree';

export interface MapStyle {
  shape?: ShapeKind;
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
  /** Escala: metros que mide una unidad del lienzo (null = sin escala, se mide en unidades). */
  metersPerUnit?: number | null;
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
  if (isPoly(e)) { const b = bounds(e); return [b.x + b.w / 2, b.y + b.h / 2]; }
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

/**
 * Cambia el tamaño desde la esquina inferior derecha: el rect su ancho y alto, el círculo su radio (la esquina de su caja
 * queda bajo el puntero) y el polígono escala sus vértices dentro de la nueva caja. Mínimo 4 unidades.
 */
export function resizeTo(e: MapElement, px: number, py: number, grid = 0): MapElement {
  if (e.geometryType === 'rect') return { ...e, width: Math.max(4, snap(px - e.x, grid)), height: Math.max(4, snap(py - e.y, grid)) };
  if (e.geometryType === 'circle') return { ...e, radius: Math.max(4, round(Math.max(Math.abs(px - e.x), Math.abs(py - e.y)))) };
  if (isPoly(e)) {
    const b = bounds(e);
    const w = Math.max(4, snap(px - b.x, grid)), h = Math.max(4, snap(py - b.y, grid));
    const sx = b.w ? w / b.w : 1, sy = b.h ? h / b.h : 1;
    return withAbsPoints(e, absPoints(e).map(([x, y]) => [b.x + (x - b.x) * sx, b.y + (y - b.y) * sy]));
  }
  return e;
}

// ------------------------------------------------------------------------------------------------
// Polígonos: vértices editables (deformar una figura)
// ------------------------------------------------------------------------------------------------

export type Pt = [number, number];
export const isPoly = (e: MapElement) => (e.geometryType === 'polygon' || e.geometryType === 'polyline') && !!e.geometry?.points?.length;

/** Vértices en coordenadas del lienzo (los guardados son relativos a x, y), sin rotación. */
export const absPoints = (e: MapElement): Pt[] => (e.geometry?.points ?? []).map(([px, py]) => [e.x + px, e.y + py]);

/** Fija los vértices (absolutos): x, y pasa a ser la esquina de su caja y los puntos quedan relativos a ella. */
export function withAbsPoints(e: MapElement, pts: Pt[]): MapElement {
  const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
  return { ...e, x: round(minX), y: round(minY), width: null, height: null, radius: null, geometry: { points: pts.map(([x, y]) => [round(x - minX), round(y - minY)]) } };
}

const rotatePt = ([px, py]: Pt, [cx, cy]: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180, dx = px - cx, dy = py - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};

/** Aplica la rotación a los vértices (queda en 0°): así se edita cada vértice donde se ve. */
export function bakeRotation(e: MapElement): MapElement {
  if (!isPoly(e) || !e.rotationDeg) return e;
  const c = center(e);
  return { ...withAbsPoints(e, absPoints(e).map((p) => rotatePt(p, c, e.rotationDeg))), rotationDeg: 0 };
}

/** Rectángulo → polígono de 4 vértices (misma posición y giro) para poder deformarlo. */
export function toPolygon(e: MapElement): MapElement {
  if (e.geometryType !== 'rect') return e;
  const w = num(e.width), h = num(e.height);
  return { ...e, geometryType: 'polygon', width: null, height: null, geometry: { points: [[0, 0], [w, 0], [w, h], [0, h]] } };
}

export function moveVertex(e: MapElement, i: number, [px, py]: Pt, grid = 0): MapElement {
  const pts = absPoints(e);
  pts[i] = [snap(px, grid), snap(py, grid)];
  return withAbsPoints(e, pts);
}

/** Puntos medios de cada lado (para agregar un vértice). El polígono es cerrado; la línea no. */
export function midpoints(e: MapElement): Pt[] {
  const pts = absPoints(e), closed = e.geometryType === 'polygon';
  const n = closed ? pts.length : pts.length - 1;
  return Array.from({ length: Math.max(0, n) }, (_, i) => { const a = pts[i], b = pts[(i + 1) % pts.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Pt; });
}

/** Agrega un vértice en el punto medio del lado i (queda en la posición i + 1). */
export function insertVertex(e: MapElement, side: number): MapElement {
  const pts = absPoints(e);
  pts.splice(side + 1, 0, midpoints(e)[side]);
  return withAbsPoints(e, pts);
}

/** Quita un vértice (el polígono conserva al menos 3; la línea, 2). */
export function removeVertex(e: MapElement, i: number): MapElement {
  const pts = absPoints(e);
  if (pts.length <= (e.geometryType === 'polygon' ? 3 : 2)) return e;
  pts.splice(i, 1);
  return withAbsPoints(e, pts);
}

/** Área (fórmula del zapatero) en unidades² del lienzo. */
export function polygonArea(pts: Pt[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}

/** Área del elemento en unidades² (null si no tiene: textos y líneas). */
export function areaOf(e: MapElement): number | null {
  if (e.geometryType === 'rect') return e.style?.shape === 'ellipse' ? (Math.PI * num(e.width) * num(e.height)) / 4 : num(e.width) * num(e.height);
  if (e.geometryType === 'circle') return Math.PI * num(e.radius) ** 2;
  if (e.geometryType === 'polygon' && isPoly(e)) return polygonArea(absPoints(e));
  return null;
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
// Figuras: polígonos que se pueden deformar, elipse y árbol (dibujos libres, sin entidad por defecto)
// ------------------------------------------------------------------------------------------------

type Gen = (w: number, h: number) => [number, number][];
const regular = (n: number, rot = -90): Gen => (w, h) =>
  Array.from({ length: n }, (_, i) => { const a = ((rot + (360 / n) * i) * Math.PI) / 180; return [w / 2 + (w / 2) * Math.cos(a), h / 2 + (h / 2) * Math.sin(a)]; });
const star = (n: number, inner: number): Gen => (w, h) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = ((-90 + (180 / n) * i) * Math.PI) / 180, k = i % 2 ? inner : 1;
    return [w / 2 + (w / 2) * k * Math.cos(a), h / 2 + (h / 2) * k * Math.sin(a)];
  });

export interface ShapeDef {
  id: string;
  label: string;
  /** Qué representa al crearla (se puede cambiar luego con "Usar como"). */
  elementType: ElementType;
  size: [number, number];
  fill: string;
  stroke: string;
  /** Vértices dentro de una caja w × h (polígonos y líneas). */
  points?: Gen;
  kind?: ShapeKind | 'line';
  hint?: string;
}

export const SHAPES: ShapeDef[] = [
  { id: 'shape-rect', label: 'Rectángulo', elementType: 'other', size: [100, 70], fill: '#e0e7ff', stroke: '#6366f1', points: (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], hint: 'Arrastra sus esquinas para deformarlo' },
  { id: 'shape-triangle', label: 'Triángulo', elementType: 'other', size: [90, 80], fill: '#fef3c7', stroke: '#d97706', points: (w, h) => [[w / 2, 0], [w, h], [0, h]] },
  { id: 'shape-right-triangle', label: 'Triángulo recto', elementType: 'other', size: [90, 80], fill: '#fef3c7', stroke: '#d97706', points: (w, h) => [[0, 0], [w, h], [0, h]] },
  { id: 'shape-rhombus', label: 'Rombo', elementType: 'other', size: [90, 90], fill: '#fce7f3', stroke: '#db2777', points: (w, h) => [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]] },
  { id: 'shape-trapezoid', label: 'Trapecio', elementType: 'other', size: [120, 70], fill: '#e0f2fe', stroke: '#0284c7', points: (w, h) => [[w * 0.2, 0], [w * 0.8, 0], [w, h], [0, h]] },
  { id: 'shape-pentagon', label: 'Pentágono', elementType: 'other', size: [90, 90], fill: '#ede9fe', stroke: '#7c3aed', points: regular(5) },
  { id: 'shape-hexagon', label: 'Hexágono', elementType: 'other', size: [100, 90], fill: '#ccfbf1', stroke: '#0d9488', points: regular(6, 0) },
  { id: 'shape-star', label: 'Estrella', elementType: 'other', size: [90, 90], fill: '#fef9c3', stroke: '#ca8a04', points: star(5, 0.45) },
  { id: 'shape-l', label: 'Forma en L', elementType: 'other', size: [120, 100], fill: '#f5f3ee', stroke: '#8a7f6a', points: (w, h) => [[0, 0], [w * 0.45, 0], [w * 0.45, h * 0.55], [w, h * 0.55], [w, h], [0, h]] },
  { id: 'shape-ellipse', label: 'Círculo o elipse', elementType: 'other', size: [80, 80], fill: '#dcfce7', stroke: '#16a34a', kind: 'ellipse', hint: 'Estíralo desde la esquina para volverlo elipse' },
  { id: 'shape-line', label: 'Línea o sendero', elementType: 'other', size: [160, 0], fill: 'none', stroke: '#78716c', kind: 'line', points: (w) => [[0, 0], [w, 0]], hint: 'Agrega puntos desde el medio de cada tramo' },
  { id: 'shape-tree', label: 'Árbol', elementType: 'green_area', size: [22, 22], fill: '#5fb760', stroke: '#2e7d32', kind: 'tree', hint: 'Agrándalo o achícalo desde la esquina' },
];

/** Figura nueva centrada en (cx, cy). */
export function newShape(def: ShapeDef, cx: number, cy: number, grid = 0, z = 0): MapElement {
  const [w, h] = def.size;
  const base: MapElement = {
    key: localKey(), elementType: def.elementType, geometryType: 'rect', label: null, x: 0, y: 0, width: null, height: null, radius: null,
    rotationDeg: 0, zIndex: z, style: { fill: def.fill, stroke: def.stroke }, isVisible: true, isClickable: false,
  };
  if (def.kind === 'tree') return { ...base, geometryType: 'circle', x: snap(cx, grid), y: snap(cy, grid), radius: w, style: { ...base.style, shape: 'tree' } };
  if (def.kind === 'ellipse') return { ...base, x: snap(cx - w / 2, grid), y: snap(cy - h / 2, grid), width: w, height: h, style: { ...base.style, shape: 'ellipse' } };
  const pts = def.points!(w, h).map(([x, y]) => [x + snap(cx - w / 2, grid), y + snap(cy - h / 2, grid)] as Pt);
  return withAbsPoints({ ...base, geometryType: def.kind === 'line' ? 'polyline' : 'polygon' }, pts);
}

/** Copa de un árbol visto desde arriba: círculos alrededor del centro (relativos al centro, en radios). */
export function treeBlobs(r: number): { x: number; y: number; r: number }[] {
  const out = [{ x: 0, y: 0, r: r * 0.55 }];
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7 + 0.4;
    out.push({ x: round(Math.cos(a) * r * 0.5), y: round(Math.sin(a) * r * 0.5), r: round(r * (i % 2 ? 0.42 : 0.5)) });
  }
  return out;
}

/** Paleta del editor: los elementos del conjunto (enlazables) y las figuras libres. Lo que se arrastra es su id. */
export interface PaletteItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  /** Ícono (elementos) o vista previa de la figura. */
  icon?: string;
  color: string;
  fill?: string;
  preview?: { kind: 'polygon' | 'polyline' | 'ellipse' | 'tree'; points?: string };
  create: (cx: number, cy: number, grid: number, z: number) => MapElement;
}

const previewOf = (d: ShapeDef): PaletteItem['preview'] => {
  if (d.kind === 'ellipse' || d.kind === 'tree') return { kind: d.kind };
  const [w, h] = d.size, k = 18 / Math.max(w, h || 1);
  return { kind: d.kind === 'line' ? 'polyline' : 'polygon', points: d.points!(w, h).map(([x, y]) => `${round(3 + x * k)},${round(3 + y * k + (d.kind === 'line' ? 9 : (18 - h * k) / 2))}`).join(' ') };
};

export const PALETTE: PaletteItem[] = [
  ...ELEMENT_TYPES.map((d): PaletteItem => ({ id: d.type, label: d.label, group: d.group, hint: d.hint, icon: d.icon, color: d.stroke, create: (cx, cy, g, z) => newElement(d.type, cx, cy, g, z) })),
  ...SHAPES.map((d): PaletteItem => ({ id: d.id, label: d.label, group: 'Figuras', hint: d.hint, color: d.stroke, fill: d.fill, preview: previewOf(d), create: (cx, cy, g, z) => newShape(d, cx, cy, g, z) })),
];
export const paletteItem = (id: string) => PALETTE.find((p) => p.id === id) ?? null;
export const PALETTE_GROUPS = ['Estructura', 'Inmuebles', 'Servicios', 'Exterior', 'Figuras'].map((g) => ({ group: g, items: PALETTE.filter((d) => d.group === g) }));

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
