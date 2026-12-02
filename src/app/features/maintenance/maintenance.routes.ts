import { Routes } from '@angular/router';

/** /admin/mantenimiento */
export const MAINTENANCE_ROUTES: Routes = [
  { path: '', title: 'Mantenimiento', data: { permission: 'maintenance.view' }, loadComponent: () => import('./pages/maintenance-dashboard/maintenance-dashboard.component').then((m) => m.MaintenanceDashboardComponent) },
  { path: 'solicitudes', title: 'Solicitudes de mantenimiento', data: { permission: 'maintenance.view' }, loadComponent: () => import('./pages/maintenance-requests/maintenance-requests.component').then((m) => m.MaintenanceRequestsComponent) },
  { path: 'ordenes', title: 'Órdenes de trabajo', data: { permission: 'work_orders.view' }, loadComponent: () => import('./pages/work-orders/work-orders.component').then((m) => m.WorkOrdersComponent) },
  { path: 'equipos', title: 'Equipos y activos', data: { permission: 'assets.view' }, loadComponent: () => import('./pages/equipment-list/equipment-list.component').then((m) => m.EquipmentListComponent) },
  { path: 'planes', title: 'Planes preventivos', data: { permission: 'maintenance.view' }, loadComponent: () => import('./pages/maintenance-plans/maintenance-plans.component').then((m) => m.MaintenancePlansComponent) },
];
