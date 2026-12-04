import { Routes } from '@angular/router';
import { HelpArea } from './help.models';

/** Centro de ayuda de un área: /admin/ayuda y /portal/ayuda (sin permiso: cada guía filtra lo que el usuario puede ver). */
export const helpRoutes = (area: HelpArea): Routes => [
  { path: '', title: 'Centro de ayuda', data: { area }, loadComponent: () => import('./pages/help-center/help-center.page').then((m) => m.HelpCenterPage) },
  { path: ':id', title: 'Guía', data: { area }, loadComponent: () => import('./pages/guide/guide.page').then((m) => m.GuidePage) },
];
