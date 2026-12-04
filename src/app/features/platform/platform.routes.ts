import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { COMPANIES_RESOURCE, COMPLEXES_RESOURCE, PLANS_RESOURCE, PLATFORM_USERS_RESOURCE, SUBSCRIPTIONS_RESOURCE } from './platform.resources';

/** /platform — consola del superadministrador (platformGuard en app.routes; el backend exige platformOnly). */
export const PLATFORM_ROUTES: Routes = [
  { path: '', title: 'Plataforma', loadComponent: () => import('./pages/platform-dashboard/platform-dashboard.component').then((m) => m.PlatformDashboardComponent) },
  { path: 'empresas', children: resourceRoutes(COMPANIES_RESOURCE) },
  { path: 'conjuntos', children: resourceRoutes(COMPLEXES_RESOURCE) },
  { path: 'planes', children: resourceRoutes(PLANS_RESOURCE) },
  { path: 'suscripciones', children: resourceRoutes(SUBSCRIPTIONS_RESOURCE) },
  // Ruta anterior de los planes (enlaces guardados)
  { path: 'suscripciones/planes', redirectTo: 'planes', pathMatch: 'full' },
  { path: 'usuarios', children: resourceRoutes(PLATFORM_USERS_RESOURCE, { titles: { list: 'Usuarios de la plataforma' } }) },
];
