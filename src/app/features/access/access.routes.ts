import { Routes } from '@angular/router';

/** Pantallas de portería: se usan en /admin/porteria y en /gate (cada área pone su página por defecto). */
const ACCESS_PAGES: Routes = [
  { path: 'escaner', title: 'Escanear QR', data: { permission: 'visitors.check_in' }, loadComponent: () => import('./pages/qr-scanner/qr-scanner.component').then((m) => m.QrScannerComponent) },
  { path: 'visitantes', title: 'Visitantes', data: { permission: 'visitors.view' }, loadComponent: () => import('./pages/visitors-list/visitors-list.component').then((m) => m.VisitorsListComponent) },
  { path: 'visitantes/nuevo', title: 'Registrar visitante', data: { permission: 'visitors.create' }, loadComponent: () => import('./pages/visitor-create/visitor-create.component').then((m) => m.VisitorCreateComponent) },
  { path: 'visitantes/:id', title: 'Visitante', data: { permission: 'visitors.view' }, loadComponent: () => import('./pages/visitor-detail/visitor-detail.component').then((m) => m.VisitorDetailComponent) },
  { path: 'dentro', title: 'Personas dentro', data: { permission: 'access.view' }, loadComponent: () => import('./pages/people-inside/people-inside.component').then((m) => m.PeopleInsideComponent) },
  { path: 'historial', title: 'Historial de accesos', data: { permission: 'access.view' }, loadComponent: () => import('./pages/access-history/access-history.component').then((m) => m.AccessHistoryComponent) },
];

/** /admin/porteria */
export const ACCESS_ADMIN_ROUTES: Routes = [{ path: '', pathMatch: 'full', redirectTo: 'visitantes' }, ...ACCESS_PAGES];

/** /gate */
export const ACCESS_GATE_ROUTES: Routes = [{ path: '', pathMatch: 'full', redirectTo: 'escaner' }, ...ACCESS_PAGES];
