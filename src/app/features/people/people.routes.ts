import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { PERSONS_RESOURCE } from './people.resources';

/** /admin/personas — personas salen del motor CRUD (people.resources.ts). */
export const PEOPLE_ROUTES: Routes = [
  { path: 'usuarios', title: 'Usuarios', data: { permission: 'users.view' }, loadComponent: () => import('./pages/users-list/users-list.component').then((m) => m.UsersListComponent) },
  { path: 'roles', title: 'Roles y permisos', data: { permission: 'roles.view' }, loadComponent: () => import('./pages/roles-permissions/roles-permissions.component').then((m) => m.RolesPermissionsComponent) },
  ...resourceRoutes(PERSONS_RESOURCE),
];
