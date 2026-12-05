import { Routes } from '@angular/router';
import { pendingChangesGuard, resourceRoutes } from '../../shared/crud/resource-routes';
import { ACTIVE_FILTER, ResourceConfig, optionsOf } from '../../shared/crud/resource.models';
import { activeStatus } from '../../shared/catalogs/labels';
import { BUILDINGS_SOURCE, FLOORS_SOURCE } from '../../shared/catalogs/relations';
import { PROPERTIES_TABS } from '../properties/properties.resources';
import { LAYER_TYPES } from './map.models';

export const MAP_BASE = '/admin/propiedades/mapa';
export const PORTAL_MAP_BASE = '/portal/mapa';

/** Formulario → cuerpo: torre/piso solo si el tipo de plano los usa; números como números. */
export function layerPayload(b: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...b };
  const type = out['layerType'];
  if (type !== 'building' && type !== 'floor') out['buildingId'] = null;
  if (type !== 'floor') out['floorId'] = null;
  for (const k of ['canvasWidth', 'canvasHeight', 'metersPerUnit', 'sortOrder']) {
    if (k in out) out[k] = out[k] === '' || out[k] === null || out[k] === undefined ? (k === 'metersPerUnit' ? null : undefined) : Number(out[k]);
  }
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

/** Planos del conjunto (backend: /map/layers). El dibujo se hace en el editor (:id/disenar); aquí, sus datos. */
export const MAP_LAYERS_RESOURCE: ResourceConfig = {
  endpoint: '/map/layers',
  permission: 'map',
  feature: 'map_builder',
  icon: 'map',
  basePath: MAP_BASE,
  tabs: PROPERTIES_TABS,
  labels: { singular: 'plano', plural: 'Planos del conjunto', withArticle: 'el plano', create: 'Nuevo plano' },
  searchPlaceholder: 'Buscar plano',
  emptyMessage: 'Crea el plano general del conjunto y dibuja sus torres, inmuebles, zonas comunes y entradas. Puedes agregar planos por torre o por piso.',
  defaultSort: { field: 'sortOrder', direction: 'asc' },

  columns: [
    { key: 'name', header: 'Plano', primary: true, sortable: true },
    { key: 'layerType', header: 'Tipo', labels: LAYER_TYPES },
    { key: 'building.name', header: 'Torre', value: (l) => l.floor ? `${l.building?.code ?? ''} · ${l.floor.name || `Piso ${l.floor.levelNumber}`}` : l.building?.name ?? l.building?.code ?? null, hideOnMobile: true },
    { key: 'elementCount', header: 'Elementos', type: 'number', align: 'end' },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [{ key: 'layerType', label: 'Tipo', type: 'select', options: optionsOf(LAYER_TYPES) }, ACTIVE_FILTER],

  form: [
    {
      title: 'Plano',
      fields: [
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 120, placeholder: 'Ej. Plano general' },
        { key: 'layerType', label: 'Tipo', type: 'select', required: true, default: 'site', options: optionsOf(LAYER_TYPES) },
        { key: 'buildingId', label: 'Torre', type: 'relation', relation: BUILDINGS_SOURCE, visibleWhen: (v) => v['layerType'] === 'building', requiredWhen: (v) => v['layerType'] === 'building' },
        { key: 'floorId', label: 'Piso', type: 'relation', relation: FLOORS_SOURCE, visibleWhen: (v) => v['layerType'] === 'floor', requiredWhen: (v) => v['layerType'] === 'floor' },
        { key: 'sortOrder', label: 'Orden', type: 'number', min: 0, max: 999, default: 0 },
        { key: 'isActive', label: 'Visible para los residentes', type: 'boolean', default: true },
      ],
    },
    {
      title: 'Lienzo',
      description: 'Medidas del área de dibujo en unidades libres (por ejemplo, 1 unidad = 10 cm). Una imagen de fondo (foto aérea o plano escaneado) ayuda a calcar.',
      fields: [
        { key: 'canvasWidth', label: 'Ancho', type: 'number', required: true, min: 100, max: 20000, default: 1200 },
        { key: 'canvasHeight', label: 'Alto', type: 'number', required: true, min: 100, max: 20000, default: 800 },
        { key: 'metersPerUnit', label: 'Metros por unidad', help: 'A cuántos metros reales equivale una unidad del plano. Sirve para que las medidas y la regla del editor coincidan con la realidad.', type: 'decimal', min: 0.0001, step: 0.0001, hint: 'Opcional: la escala del plano' },
        { key: 'backgroundFileId', label: 'Imagen de fondo', type: 'file', accept: 'image/*', maxSizeMb: 10, full: true, hint: 'JPG o PNG, hasta 10 MB' },
      ],
    },
  ],
  toPayload: layerPayload,

  title: (l) => l.name,
  subtitle: (l) => LAYER_TYPES[l.layerType],
  status: (l) => activeStatus(l),
};

/** /admin/propiedades/mapa: listado y formularios del motor; el detalle es la vista del plano y :id/disenar el editor. */
export function mapAdminRoutes(): Routes {
  const routes = resourceRoutes(MAP_LAYERS_RESOURCE, { titles: { list: 'Mapa del conjunto', detail: 'Plano' } }).map((r) =>
    r.path === ':id' ? { ...r, data: { ...r.data, area: 'admin' }, loadComponent: () => import('./pages/map-view/map-view.page').then((m) => m.MapViewPage) } : r);
  return [
    ...routes,
    {
      path: ':id/disenar', title: 'Diseñar plano', data: { permission: 'map.update', feature: 'map_builder' }, canDeactivate: [pendingChangesGuard],
      loadComponent: () => import('./pages/map-editor/map-editor.page').then((m) => m.MapEditorPage),
    },
  ];
}

/** /portal/mapa: el plano con las viviendas del usuario resaltadas. */
export const PORTAL_MAP_ROUTES: Routes = [
  { path: '', title: 'Mapa del conjunto', data: { area: 'portal' }, loadComponent: () => import('./pages/map-view/map-view.page').then((m) => m.MapViewPage) },
  { path: ':id', title: 'Mapa del conjunto', data: { area: 'portal' }, loadComponent: () => import('./pages/map-view/map-view.page').then((m) => m.MapViewPage) },
];
