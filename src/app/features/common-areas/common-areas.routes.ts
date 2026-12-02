import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { COMMON_AREAS_RESOURCE, RESERVATIONS_RESOURCE } from './common-areas.resources';

/** /admin/zonas-comunes — zonas y reservas salen del motor CRUD (common-areas.resources.ts). */
export const COMMON_AREAS_ROUTES: Routes = [
  { path: 'reservas', children: resourceRoutes(RESERVATIONS_RESOURCE) },
  {
    path: 'agenda',
    title: 'Agenda de reservas',
    data: { permission: 'reservations.view' },
    loadComponent: () => import('./pages/reservations-agenda/reservations-agenda.page').then((m) => m.ReservationsAgendaPage),
  },
  { path: 'calendario', redirectTo: 'agenda' },
  ...resourceRoutes(COMMON_AREAS_RESOURCE),
];
