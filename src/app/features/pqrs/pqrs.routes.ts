import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { pqrsResources } from './pqrs.resources';

const r = pqrsResources('/admin/pqrs', { staffTabs: true });

/** /admin/pqrs — solicitudes y categorías salen del motor CRUD (pqrs.resources.ts). */
export const PQRS_ROUTES: Routes = [
  {
    path: 'indicadores',
    title: 'Indicadores de PQRS',
    data: { permission: 'pqrs.assign', tabs: r.tabs },
    loadComponent: () => import('./pages/pqrs-stats/pqrs-stats.page').then((m) => m.PqrsStatsPage),
  },
  { path: 'categorias', children: resourceRoutes(r.categories).slice(0, 2) }, // listado y crear (se editan desde el listado)
  { path: 'nueva', redirectTo: 'nuevo' },
  ...resourceRoutes(r.tickets, { titles: { list: 'PQRS', detail: 'Solicitud' } }),
];
