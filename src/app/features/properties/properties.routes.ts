import { Routes } from '@angular/router';

/** /admin/propiedades — data.permission la revisa permissionGuard (con varios basta uno). */
export const PROPERTIES_ROUTES: Routes = [
  { path: '', title: 'Propiedades', loadComponent: () => import('./pages/property-list/property-list.component').then((m) => m.PropertyListComponent) },
  { path: 'nueva', title: 'Nueva propiedad', data: { permission: 'units.create' }, loadComponent: () => import('./pages/property-create/property-create.component').then((m) => m.PropertyCreateComponent) },
  { path: 'mapa', title: 'Mapa del conjunto', data: { permission: 'map.view', feature: 'map_builder' }, loadComponent: () => import('./pages/property-map/property-map.component').then((m) => m.PropertyMapComponent) },
  { path: ':id', title: 'Propiedad', loadComponent: () => import('./pages/property-detail/property-detail.component').then((m) => m.PropertyDetailComponent) },
];
