import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { mapAdminRoutes } from '../map/map.resources';
import { BUILDINGS_RESOURCE, FLOORS_RESOURCE, UNITS_RESOURCE } from './properties.resources';

/** /admin/propiedades — inmuebles y torres salen del motor CRUD (properties.resources.ts). */
export const PROPERTIES_ROUTES: Routes = [
  { path: 'torres', children: resourceRoutes(BUILDINGS_RESOURCE) },
  { path: 'pisos', children: resourceRoutes(FLOORS_RESOURCE) },
  // Mapa interactivo: listado de planos, vista con estado en vivo y constructor visual
  { path: 'mapa', data: { permission: 'map.view', feature: 'map_builder' }, children: mapAdminRoutes() },
  ...resourceRoutes(UNITS_RESOURCE),
];
