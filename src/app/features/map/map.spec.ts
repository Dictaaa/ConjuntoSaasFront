import { PORTAL_NAV } from '../../layout/navigation';
import { labelSize } from './components/map-shape/map-shape.component';
import { fitCamera, fitZoom, formatArea, formatLength, nextZoom, niceStep, panBy, rulerStep, ticks, zoomAt } from './map-dom';
import {
  ELEMENT_TYPES, History, MapElement, PALETTE, PALETTE_GROUPS, SHAPES, absPoints, areaOf, bakeRotation, bounds, center, duplicate, elementsPayload,
  entityFacts, entityLink, fromApi, insertVertex, midpoints, moveTo, moveVertex, newElement, newShape, normalizeRotation, paletteItem, removeVertex,
  resizeTo, restack, snap, toPolygon, treeBlobs, typeDef, unitGrid, unrotate, viewFill,
} from './map.models';
import { MAP_LAYERS_RESOURCE, PORTAL_MAP_ROUTES, layerPayload, mapAdminRoutes } from './map.resources';

const canvas = { w: 1000, h: 800 };
const unit = (p: Partial<MapElement> = {}): MapElement => ({ ...newElement('unit', 100, 100), ...p });

describe('Mapa: geometría', () => {
  it('cada tipo de la paleta nace con su forma y tamaño, centrado donde se suelta', () => {
    const b = newElement('building', 200, 150, 10);
    expect(b.geometryType).toBe('rect');
    expect([b.x, b.y, b.width, b.height]).toEqual([120, 100, 160, 100]);
    const door = newElement('access_point', 33, 47, 10);
    expect([door.geometryType, door.x, door.y, door.radius]).toEqual(['circle', 30, 50, 18]);
    expect(newElement('label', 10, 10).geometryType).toBe('point');
    expect(newElement('boundary', 0, 0).isClickable).toBeFalse();
    expect(new Set(ELEMENT_TYPES.map((t) => t.type)).size).toBe(ELEMENT_TYPES.length);
    expect(typeDef('desconocido').type).toBe('other');
  });

  it('mover se ajusta a la cuadrícula y no se sale del lienzo', () => {
    expect(snap(37, 10)).toBe(40);
    expect(snap(37.333, 0)).toBe(37.33);
    const e = unit({ x: 100, y: 100, width: 60, height: 45 });
    expect([moveTo(e, 233, 118, canvas, 10).x, moveTo(e, 233, 118, canvas, 10).y]).toEqual([230, 120]);
    expect([moveTo(e, -50, 2000, canvas).x, moveTo(e, -50, 2000, canvas).y]).toEqual([0, 755]);
    const c = newElement('asset', 500, 500);
    expect(moveTo(c, -100, 5, canvas).x).toBe(12); // el círculo se mueve por su centro: queda el radio adentro
  });

  it('redimensionar: rectángulo desde la esquina, círculo por el radio, con mínimo', () => {
    const e = unit({ x: 100, y: 100 });
    expect([resizeTo(e, 183, 161, 10).width, resizeTo(e, 183, 161, 10).height]).toEqual([80, 60]);
    expect(resizeTo(e, 90, 90).width).toBe(4);
    expect(resizeTo(newElement('asset', 50, 50), 50, 80).radius).toBe(30);
  });

  it('rotación normalizada y redimensionado de un elemento girado', () => {
    expect(normalizeRotation(370)).toBe(10);
    expect(normalizeRotation(-190)).toBe(170);
    const [x, y] = unrotate([0, 10], [0, 0], 90);
    expect(Math.round(x)).toBe(10);
    expect(Math.round(y)).toBe(0);
    const r = unit({ x: 0, y: 0, width: 100, height: 50 });
    expect(center(r)).toEqual([50, 25]);
    expect(bounds(newElement('asset', 50, 50))).toEqual({ x: 38, y: 38, w: 24, h: 24 });
  });

  it('duplicar no copia la entidad; al frente y al fondo', () => {
    const e = unit({ id: 'e1', unitId: 'u1', zIndex: 2 });
    const d = duplicate(e);
    expect(d.unitId).toBeNull();
    expect(d.id).toBeUndefined();
    expect(d.key).not.toBe(e.key);
    const other = unit({ zIndex: 5 });
    expect(restack([e, other], e.key, 'front').find((x) => x.key === e.key)!.zIndex).toBe(6);
    expect(restack([e, other], e.key, 'back').find((x) => x.key === e.key)!.zIndex).toBe(-1);
  });

  it('agregar inmuebles en bloque: filas, sin repetir los ya ubicados', () => {
    const units = ['101', '102', '103', '201'].map((code, i) => ({ id: `u${i}`, code }));
    const cells = unitGrid(units, new Set(['u1']), { x0: 20, y0: 20, cols: 2, w: 50, h: 40, gap: 10 });
    expect(cells.map((c) => c.label)).toEqual(['101', '103', '201']);
    expect(cells.map((c) => [c.x, c.y])).toEqual([[20, 20], [80, 20], [20, 70]]);
    expect(cells[0].unitId).toBe('u0');
  });

  it('historial: deshacer y rehacer', () => {
    const h = new History<number>();
    h.push(1);
    h.push(2);
    expect(h.undo(3)).toBe(2);
    expect(h.undo(2)).toBe(1);
    expect(h.canUndo).toBeFalse();
    expect(h.redo(1)).toBe(2);
    h.push(9);
    expect(h.canRedo).toBeFalse();
  });

  it('cuerpo para guardar: id solo si existe, enlaces explícitos y estilo sin vacíos', () => {
    const saved = fromApi({ id: 'e1', elementType: 'unit', geometryType: 'rect', x: '10.5', y: '20', width: '60', height: '45', rotationDeg: '370', zIndex: 1, unitId: 'u1', style: { fill: '' }, entity: { label: '101' } });
    const fresh = newElement('road', 100, 100);
    const { elements } = elementsPayload([saved, fresh]);
    expect(elements[0]['id']).toBe('e1');
    expect(elements[0]['x']).toBe(10.5);
    expect(elements[0]['rotationDeg']).toBe(10);
    expect(elements[0]['unitId']).toBe('u1');
    expect(elements[0]['style']).toEqual({});
    expect('entity' in elements[0]).toBeFalse();
    expect('id' in elements[1]).toBeFalse();
    expect(elements[1]['buildingId']).toBeNull();
  });
});

describe('Mapa: vista de estado', () => {
  const withEntity = (entity: any, p: Partial<MapElement> = {}) => unit({ unitId: 'u1', entity, ...p });

  it('colores por ocupación, cartera y mis viviendas', () => {
    expect(viewFill(withEntity({ occupancyStatus: 'owner_occupied' }), 'occupancy')).toBe('#bbf7d0');
    expect(viewFill(withEntity({ occupancyStatus: 'vacant' }), 'occupancy')).toBe('#fde68a');
    expect(viewFill(withEntity({ overdue: 100, balance: 100 }), 'arrears')).toBe('#fecaca');
    expect(viewFill(withEntity({ overdue: 0, balance: 50 }), 'arrears')).toBe('#fde68a');
    expect(viewFill(withEntity({ overdue: 0, balance: 0 }), 'arrears')).toBe('#bbf7d0');
    expect(viewFill(withEntity({}), 'arrears')).toBe('#e5e7eb');
    expect(viewFill(withEntity({ mine: true }), 'mine')).toBe('#86efac');
    const road = newElement('road', 0, 0);
    expect(viewFill(road, 'occupancy')).toBe(typeDef('road').fill);
    expect(viewFill({ ...newElement('common_area', 0, 0), commonAreaId: 'a', entity: { inUse: true, status: 'available' } }, 'occupancy')).toBe('#bfdbfe');
  });

  it('enlaces según el área: la administración a la ficha, el portal a reservar o a su vivienda', () => {
    const area = { ...newElement('common_area', 0, 0), commonAreaId: 'a1', entity: { requiresReservation: true } };
    expect(entityLink(area, 'admin')!.link).toEqual(['/admin/zonas-comunes', 'a1']);
    expect(entityLink(area, 'portal')).toEqual({ link: ['/portal/reservas/nuevo'], queryParams: { commonAreaId: 'a1' }, label: 'Reservar' });
    expect(entityLink(withEntity({ mine: false }), 'portal')).toBeNull();
    expect(entityLink(withEntity({ mine: true }), 'portal')!.link).toEqual(['/portal/mi-vivienda']);
    expect(entityLink(newElement('road', 0, 0), 'admin')).toBeNull();
  });

  it('ficha rápida: la cartera solo para quien puede verla', () => {
    const e = withEntity({ occupancyStatus: 'rented', overdue: 10, balance: 10 });
    expect(entityFacts(e, true)).toEqual(['Arrendado', 'En mora']);
    expect(entityFacts(e, false)).toEqual(['Arrendado']);
  });

  it('zoom y letra proporcionales', () => {
    expect(fitZoom(600, 1200)).toBe(0.5);
    expect(fitZoom(100000, 100)).toBe(4);
    expect(nextZoom(1, 1)).toBe(1.25);
    expect(nextZoom(0.1, -1)).toBe(0.1);
    expect(labelSize(unit({ width: 60, height: 45 }))).toBe(15);
    expect(labelSize(unit({ width: 20, height: 10 }))).toBe(7);
    expect(labelSize(newElement('label', 0, 0))).toBe(16);
  });
});

describe('Mapa: planos y rutas', () => {
  it('torre y piso solo cuando el tipo de plano los usa', () => {
    expect(layerPayload({ name: 'General', layerType: 'site', buildingId: 'b1', floorId: 'f1', canvasWidth: '1200', metersPerUnit: '' }))
      .toEqual({ name: 'General', layerType: 'site', buildingId: null, floorId: null, canvasWidth: 1200, metersPerUnit: null });
    expect(layerPayload({ layerType: 'floor', buildingId: null, floorId: 'f1' })).toEqual({ layerType: 'floor', buildingId: null, floorId: 'f1' });
  });

  it('el detalle es la vista del plano y el editor protege los cambios sin guardar', () => {
    const routes = mapAdminRoutes();
    expect(routes.map((r) => r.path)).toEqual(['', 'nuevo', ':id', ':id/editar', ':id/disenar']);
    const editor = routes.find((r) => r.path === ':id/disenar')!;
    expect(editor.canDeactivate?.length).toBe(1);
    expect(editor.data!['permission']).toBe('map.update');
    expect(routes.find((r) => r.path === ':id')!.data!['area']).toBe('admin');
    expect(PORTAL_MAP_ROUTES.every((r) => r.data!['area'] === 'portal')).toBeTrue();
    expect(MAP_LAYERS_RESOURCE.feature).toBe('map_builder');
    expect(PORTAL_NAV.map((i) => i.link)).toContain('/portal/mapa');
  });
});

describe('Mapa: figuras y deformación', () => {
  const shape = (id: string) => newShape(SHAPES.find((d) => d.id === id)!, 100, 100);
  const n = (v: string) => v.replace(/[\u00a0\u202f]/g, ' ');

  it('la paleta trae las figuras con ids únicos y cada una crea su geometría', () => {
    expect(new Set(PALETTE.map((p) => p.id)).size).toBe(PALETTE.length);
    expect(PALETTE_GROUPS.find((g) => g.group === 'Figuras')!.items.length).toBe(SHAPES.length);
    const tri = shape('shape-triangle');
    expect(tri.geometryType).toBe('polygon');
    expect(tri.geometry!.points).toEqual([[45, 0], [90, 80], [0, 80]]);
    expect([tri.x, tri.y]).toEqual([55, 60]);
    expect(shape('shape-rhombus').geometry!.points.length).toBe(4);
    expect(shape('shape-hexagon').geometry!.points.length).toBe(6);
    expect(shape('shape-star').geometry!.points.length).toBe(10);
    expect(shape('shape-line').geometryType).toBe('polyline');
    const el = shape('shape-ellipse');
    expect([el.geometryType, el.style.shape, el.width]).toEqual(['rect', 'ellipse', 80]);
    const tree = shape('shape-tree');
    expect([tree.geometryType, tree.style.shape, tree.radius, tree.elementType]).toEqual(['circle', 'tree', 22, 'green_area']);
    expect(paletteItem('building')!.create(50, 50, 0, 0).elementType).toBe('building');
    expect(paletteItem('nada')).toBeNull();
  });

  it('cuerpo para guardar: el polígono lleva sus puntos y el estilo su variante', () => {
    const { elements } = elementsPayload([shape('shape-triangle'), shape('shape-tree')]);
    expect(elements[0]['geometry']).toEqual({ points: [[45, 0], [90, 80], [0, 80]] });
    expect(elements[1]['style']).toEqual({ shape: 'tree', fill: '#5fb760', stroke: '#2e7d32' });
  });

  it('mover un vértice deforma la figura y recalcula su caja', () => {
    const sq = shape('shape-rect'); // 100 × 70 en (50, 65)
    const t = moveVertex(sq, 1, [200, 40]); // esquina superior derecha más afuera y arriba
    expect(absPoints(t)).toEqual([[50, 65], [200, 40], [150, 135], [50, 135]]);
    expect([t.x, t.y]).toEqual([50, 40]);
    expect(bounds(t)).toEqual({ x: 50, y: 40, w: 150, h: 95 });
    expect(moveVertex(sq, 0, [33, 47], 10).geometry!.points[0]).toEqual([0, 0]); // se ajusta a la cuadrícula: (30, 50)
  });

  it('agregar y quitar vértices (el polígono conserva 3; la línea 2)', () => {
    const tri = shape('shape-triangle');
    expect(midpoints(tri).length).toBe(3);
    const four = insertVertex(tri, 0);
    expect(absPoints(four)[1]).toEqual([122.5, 100]);
    expect(removeVertex(four, 1).geometry!.points).toEqual(tri.geometry!.points);
    expect(removeVertex(tri, 0)).toBe(tri);
    const line = shape('shape-line');
    expect(midpoints(line).length).toBe(1);
    expect(removeVertex(line, 0)).toBe(line);
  });

  it('deformar un rectángulo y aplicar el giro a los vértices', () => {
    const r = toPolygon(unit({ x: 10, y: 20, width: 60, height: 40, rotationDeg: 90 }));
    expect(r.geometryType).toBe('polygon');
    expect(absPoints(r)).toEqual([[10, 20], [70, 20], [70, 60], [10, 60]]);
    const baked = bakeRotation(r);
    expect(baked.rotationDeg).toBe(0);
    expect(bounds(baked)).toEqual({ x: 20, y: 10, w: 40, h: 60 }); // girado 90° alrededor de su centro (40, 40)
    expect(center(baked)).toEqual([40, 40]);
  });

  it('redimensionar escala los vértices; el círculo no salta al tomar la esquina', () => {
    const tri = shape('shape-triangle'); // caja 90 × 80 en (55, 60)
    const big = resizeTo(tri, 55 + 180, 60 + 40);
    expect(big.geometry!.points).toEqual([[90, 0], [180, 40], [0, 40]]);
    const tree = shape('shape-tree');
    const b = bounds(tree);
    expect(resizeTo(tree, b.x + b.w, b.y + b.h).radius).toBe(22);
  });

  it('áreas y copa del árbol', () => {
    expect(areaOf(shape('shape-rect'))).toBe(7000);
    expect(areaOf(shape('shape-triangle'))).toBe(3600);
    expect(Math.round(areaOf(shape('shape-ellipse'))!)).toBe(5027);
    expect(areaOf(shape('shape-line'))).toBeNull();
    const blobs = treeBlobs(20);
    expect(blobs.length).toBe(8);
    expect(blobs.every((p) => Math.hypot(p.x, p.y) + p.r <= 20.01)).toBeTrue(); // no se sale de su radio
  });

  it('cámara: encuadre, zoom hacia el cursor y desplazamiento', () => {
    const c = fitCamera({ w: 1000, h: 500 }, { w: 564, h: 400 }, 32);
    expect(c.zoom).toBe(0.5);
    expect([c.x, c.y]).toEqual([-64, -150]);
    const z = zoomAt({ x: 0, y: 0, zoom: 1 }, 2, [100, 50]);
    expect(z).toEqual({ x: 50, y: 25, zoom: 2 }); // el punto (100, 50) queda en el mismo lugar de la pantalla
    expect(zoomAt({ x: 0, y: 0, zoom: 9 }, 10, [0, 0]).zoom).toBe(10);
    expect(panBy({ x: 10, y: 10, zoom: 2 }, 40, -20)).toEqual({ x: -10, y: 20, zoom: 2 });
  });

  it('reglas: pasos redondos en metros y medidas legibles', () => {
    expect([niceStep(0.7), niceStep(3), niceStep(7), niceStep(64)]).toEqual([1, 5, 10, 100]);
    expect(ticks(-15, 30, 10)).toEqual([-10, 0, 10, 20, 30]);
    expect(rulerStep(1, 0.1)).toBe(100); // 64 px = 6,4 m → paso de 10 m = 100 unidades
    expect(rulerStep(1, null)).toBe(100);
    expect(n(formatLength(125, 0.1))).toBe('12,5 m');
    expect(n(formatLength(20000, 0.1))).toBe('2 km');
    expect(formatLength(40, null)).toBe('40 u');
    expect(n(formatArea(7000, 0.1))).toBe('70 m²');
  });
});
