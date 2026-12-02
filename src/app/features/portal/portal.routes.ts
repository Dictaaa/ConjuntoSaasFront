import { Routes } from '@angular/router';

/** /portal — residentes y propietarios */
export const PORTAL_ROUTES: Routes = [
  { path: '', title: 'Inicio', loadComponent: () => import('./pages/portal-dashboard/portal-dashboard.component').then((m) => m.PortalDashboardComponent) },
  { path: 'mi-vivienda', title: 'Mi vivienda', loadComponent: () => import('./pages/my-property/my-property.component').then((m) => m.MyPropertyComponent) },
  { path: 'pagos', title: 'Mis pagos', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/my-payments/my-payments.component').then((m) => m.MyPaymentsComponent) },
  { path: 'reservas', title: 'Mis reservas', data: { permission: 'reservations.view' }, loadComponent: () => import('./pages/my-reservations/my-reservations.component').then((m) => m.MyReservationsComponent) },
  { path: 'visitantes', title: 'Mis visitantes', data: { permission: 'visitors.view' }, loadComponent: () => import('./pages/my-visitors/my-visitors.component').then((m) => m.MyVisitorsComponent) },
  { path: 'pqrs', title: 'Mis PQRS', data: { permission: 'pqrs.view' }, loadComponent: () => import('./pages/my-pqrs/my-pqrs.component').then((m) => m.MyPqrsComponent) },
  { path: 'comunicados', title: 'Comunicados', data: { permission: 'announcements.view' }, loadComponent: () => import('./pages/my-communications/my-communications.component').then((m) => m.MyCommunicationsComponent) },
  { path: 'documentos', title: 'Documentos', data: { permission: 'documents.view' }, loadComponent: () => import('./pages/my-documents/my-documents.component').then((m) => m.MyDocumentsComponent) },
];
