import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { BUILDINGS_RESOURCE, FLOORS_RESOURCE, UNITS_RESOURCE } from './properties.resources';

/** /admin/propiedades — inmuebles y torres salen del motor CRUD (properties.resources.ts). */
export const PROPERTIES_ROUTES: Routes = [
  { path: 'torres', children: resourceRoutes(BUILDINGS_RESOURCE) },
  { path: 'pisos', children: resourceRoutes(FLOORS_RESOURCE) },
  {
    path: 'mapa',
    title: 'Mapa del conjunto',
    data: { permission: 'map.view', feature: 'map_builder' },
    loadComponent: () => import('./pages/property-map/property-map.component').then((m) => m.PropertyMapComponent),
  },
  ...resourceRoutes(UNITS_RESOURCE),
];
