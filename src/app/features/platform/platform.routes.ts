import { Routes } from '@angular/router';

/** /platform — consola del superadministrador (el backend aún no tiene estas APIs) */
export const PLATFORM_ROUTES: Routes = [
  { path: '', title: 'Plataforma', loadComponent: () => import('./pages/platform-dashboard/platform-dashboard.component').then((m) => m.PlatformDashboardComponent) },
  { path: 'conjuntos', title: 'Conjuntos', loadComponent: () => import('./pages/complexes-list/complexes-list.component').then((m) => m.ComplexesListComponent) },
  { path: 'suscripciones', title: 'Suscripciones', loadComponent: () => import('./pages/subscriptions/subscriptions.component').then((m) => m.SubscriptionsComponent) },
  { path: 'usuarios', title: 'Usuarios de la plataforma', loadComponent: () => import('./pages/platform-users/platform-users.component').then((m) => m.PlatformUsersComponent) },
];
