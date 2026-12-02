import { Routes } from '@angular/router';

/** /admin/pqrs */
export const PQRS_ROUTES: Routes = [
  { path: '', title: 'PQRS', loadComponent: () => import('./pages/tickets-list/tickets-list.component').then((m) => m.TicketsListComponent) },
  { path: 'nueva', title: 'Nueva PQRS', data: { permission: 'pqrs.create' }, loadComponent: () => import('./pages/ticket-create/ticket-create.component').then((m) => m.TicketCreateComponent) },
  { path: 'categorias', title: 'Categorías de PQRS', data: { permission: 'settings.view' }, loadComponent: () => import('./pages/categories-list/categories-list.component').then((m) => m.CategoriesListComponent) },
  { path: ':id', title: 'PQRS', loadComponent: () => import('./pages/ticket-detail/ticket-detail.component').then((m) => m.TicketDetailComponent) },
];
