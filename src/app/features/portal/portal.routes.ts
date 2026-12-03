import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { assemblyRoutes } from '../assemblies/assemblies.routes';
import { communicationsResources } from '../communications/communications.resources';
import { pqrsResources } from '../pqrs/pqrs.resources';

/** /portal — residentes y propietarios */
export const PORTAL_ROUTES: Routes = [
  { path: '', title: 'Inicio', loadComponent: () => import('./pages/portal-dashboard/portal-dashboard.component').then((m) => m.PortalDashboardComponent) },
  { path: 'mi-vivienda', title: 'Mi vivienda', loadComponent: () => import('./pages/my-property/my-property.component').then((m) => m.MyPropertyComponent) },
  { path: 'pagos', title: 'Mis pagos', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/my-payments/my-payments.component').then((m) => m.MyPaymentsComponent) },
  { path: 'reservas', title: 'Mis reservas', data: { permission: 'reservations.view' }, loadComponent: () => import('./pages/my-reservations/my-reservations.component').then((m) => m.MyReservationsComponent) },
  { path: 'visitantes', title: 'Mis visitantes', data: { permission: 'visitors.view' }, loadComponent: () => import('./pages/my-visitors/my-visitors.component').then((m) => m.MyVisitorsComponent) },
  // PQRS del residente: la misma configuración que usa la administración; los permisos deciden qué ve y qué puede hacer.
  { path: 'pqrs', children: resourceRoutes(pqrsResources('/portal/pqrs').tickets, { titles: { list: 'Mis PQRS', detail: 'Mi solicitud' } }) },
  // Comunicados: la misma configuración de la administración; el backend solo devuelve los publicados y dirigidos al residente.
  { path: 'comunicados', children: resourceRoutes(communicationsResources('/portal/comunicados').announcements) },
  // Asambleas: convocatorias, quórum, poderes, voto en línea y actas del propietario (misma configuración de la administración).
  { path: 'asambleas', data: { permission: 'assemblies.view', feature: 'assemblies' }, children: assemblyRoutes('/portal/asambleas') },
  { path: 'notificaciones', title: 'Notificaciones', data: { area: 'portal' }, loadComponent: () => import('../communications/pages/notifications-inbox/notifications-inbox.page').then((m) => m.NotificationsInboxPage) },
  { path: 'documentos', title: 'Documentos', data: { permission: 'documents.view' }, loadComponent: () => import('./pages/my-documents/my-documents.component').then((m) => m.MyDocumentsComponent) },
];
