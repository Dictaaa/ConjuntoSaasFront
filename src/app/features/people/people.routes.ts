import { Routes } from '@angular/router';

/** /admin/personas */
export const PEOPLE_ROUTES: Routes = [
  { path: '', title: 'Personas', data: { permission: 'persons.view' }, loadComponent: () => import('./pages/people-list/people-list.component').then((m) => m.PeopleListComponent) },
  { path: 'nueva', title: 'Nueva persona', data: { permission: 'persons.create' }, loadComponent: () => import('./pages/person-create/person-create.component').then((m) => m.PersonCreateComponent) },
  { path: 'usuarios', title: 'Usuarios', data: { permission: 'users.view' }, loadComponent: () => import('./pages/users-list/users-list.component').then((m) => m.UsersListComponent) },
  { path: 'roles', title: 'Roles y permisos', data: { permission: 'roles.view' }, loadComponent: () => import('./pages/roles-permissions/roles-permissions.component').then((m) => m.RolesPermissionsComponent) },
  { path: ':id', title: 'Persona', data: { permission: 'persons.view' }, loadComponent: () => import('./pages/person-detail/person-detail.component').then((m) => m.PersonDetailComponent) },
];
