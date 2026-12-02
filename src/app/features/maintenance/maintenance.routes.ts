import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import {
  ASSETS_RESOURCE,
  MAINTENANCE_CATEGORIES_RESOURCE,
  MAINTENANCE_PLANS_RESOURCE,
  MAINTENANCE_REQUESTS_RESOURCE,
  WORK_ORDERS_RESOURCE,
} from './maintenance.resources';

/** /admin/mantenimiento — todo sale del motor CRUD (maintenance.resources.ts) salvo el resumen. */
export const MAINTENANCE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Mantenimiento',
    data: { permission: 'maintenance.view' },
    loadComponent: () => import('./pages/maintenance-dashboard/maintenance-dashboard.page').then((m) => m.MaintenanceDashboardPage),
  },
  { path: 'solicitudes', children: resourceRoutes(MAINTENANCE_REQUESTS_RESOURCE) },
  { path: 'ordenes', children: resourceRoutes(WORK_ORDERS_RESOURCE) },
  { path: 'equipos', children: resourceRoutes(ASSETS_RESOURCE) },
  { path: 'planes', children: resourceRoutes(MAINTENANCE_PLANS_RESOURCE) },
  { path: 'categorias', children: resourceRoutes(MAINTENANCE_CATEGORIES_RESOURCE) },
];
