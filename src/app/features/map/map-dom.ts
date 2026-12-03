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
