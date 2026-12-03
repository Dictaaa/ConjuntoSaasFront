import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { PERSONS_RESOURCE, ROLES_RESOURCE, USERS_RESOURCE } from './people.resources';

/** /admin/personas — personas, usuarios (membresías) y roles salen del motor CRUD (people.resources.ts). */
export const PEOPLE_ROUTES: Routes = [
  { path: 'usuarios', children: resourceRoutes(USERS_RESOURCE) },
  { path: 'roles', children: resourceRoutes(ROLES_RESOURCE) },
  ...resourceRoutes(PERSONS_RESOURCE),
];
