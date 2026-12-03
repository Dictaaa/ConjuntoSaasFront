/** Coordenadas del lienzo (unidades del viewBox) de un evento del puntero sobre el <svg>. */
export function svgPoint(svg: SVGSVGElement, ev: { clientX: number; clientY: number }): [number, number] {
  const m = svg.getScreenCTM();
  if (!m) return [0, 0];
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}

/** Zoom que hace caber el lienzo en el ancho disponible (entre 10 % y 400 %). */
export const fitZoom = (available: number, canvasWidth: number) => Math.min(4, Math.max(0.1, Math.floor((available / canvasWidth) * 20) / 20));
export const ZOOM_STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
export const nextZoom = (z: number, dir: 1 | -1) =>
  dir > 0 ? ZOOM_STEPS.find((s) => s > z + 0.001) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1] : [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001) ?? ZOOM_STEPS[0];

// ------------------------------------------------------------------------------------------------
// Cámara del lienzo: qué parte del plano se ve. x, y = esquina superior izquierda visible (unidades del lienzo);
// zoom = píxeles de pantalla por unidad. El <svg> ocupa todo el visor y su viewBox sale de aquí.
// ------------------------------------------------------------------------------------------------

export interface Camera { x: number; y: number; zoom: number }
export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 10;
export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/** Encuadra todo el lienzo, centrado, en un visor de screen.w × screen.h píxeles. */
export function fitCamera(canvas: { w: number; h: number }, screen: { w: number; h: number }, pad = 32): Camera {
  const zoom = clampZoom(Math.min((screen.w - pad * 2) / canvas.w, (screen.h - pad * 2) / canvas.h));
  return { zoom, x: canvas.w / 2 - screen.w / 2 / zoom, y: canvas.h / 2 - screen.h / 2 / zoom };
}

/** Acerca o aleja manteniendo quieto el punto del lienzo que está bajo el cursor. */
export function zoomAt(c: Camera, factor: number, [px, py]: [number, number]): Camera {
  const zoom = clampZoom(c.zoom * factor), k = c.zoom / zoom;
  return { zoom, x: px - (px - c.x) * k, y: py - (py - c.y) * k };
}

/** Desplaza la vista lo que se arrastró en píxeles de pantalla. */
export const panBy = (c: Camera, dx: number, dy: number): Camera => ({ ...c, x: c.x - dx / c.zoom, y: c.y - dy / c.zoom });

/** Factor de zoom de la rueda (la del touchpad llega en píxeles; la del mouse a veces en líneas). */
export const wheelFactor = (deltaY: number, deltaMode = 0) => Math.exp(-deltaY * (deltaMode === 1 ? 0.05 : 0.0015));

export const viewBox = (c: Camera, screen: { w: number; h: number }) => `${c.x} ${c.y} ${screen.w / c.zoom} ${screen.h / c.zoom}`;

// ------------------------------------------------------------------------------------------------
// Reglas y medidas (metros si el plano tiene escala; si no, unidades del lienzo)
// ------------------------------------------------------------------------------------------------

/** Paso "redondo" (1, 2 o 5 × 10ⁿ) mayor o igual a min. */
export function niceStep(min: number): number {
  if (!(min > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(min));
  for (const m of [1, 2, 5]) if (m * p >= min * (1 - 1e-9)) return m * p;
  return 10 * p;
}

/** Valores múltiplos de step entre from y to (máximo 400). */
export function ticks(from: number, to: number, step: number): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(from / step) * step; v <= to + 1e-9 && out.length < 400; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/**
 * Separación de las marcas de la regla en unidades del lienzo, para que queden al menos a minPx píxeles. Con escala, el
 * paso es redondo en metros (1, 2, 5, 10 m…); sin escala, en unidades.
 */
export function rulerStep(zoom: number, metersPerUnit: number | null | undefined, minPx = 64): number {
  const m = metersPerUnit && metersPerUnit > 0 ? metersPerUnit : 1;
  return niceStep((minPx / zoom) * m) / m;
}

const nf = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

/** Número de la regla (sin unidad): metros si hay escala. */
export const rulerLabel = (units: number, metersPerUnit: number | null | undefined) => nf.format(metersPerUnit ? units * metersPerUnit : units);

/** Longitud legible: "12,5 m", "1,2 km" o "40 u" sin escala. */
export function formatLength(units: number, metersPerUnit: number | null | undefined): string {
  if (!metersPerUnit) return `${nf.format(units)} u`;
  const m = units * metersPerUnit;
  return m >= 1000 ? `${nf.format(m / 1000)} km` : `${nf.format(m)} m`;
}

/** Área legible: "120 m²" (o "u²" sin escala). */
export function formatArea(units2: number, metersPerUnit: number | null | undefined): string {
  if (!metersPerUnit) return `${nf.format(Math.round(units2))} u²`;
  return `${nf.format(Math.round(units2 * metersPerUnit * metersPerUnit * 100) / 100)} m²`;
}
