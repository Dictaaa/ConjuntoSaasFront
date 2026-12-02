import { Routes } from '@angular/router';

/** /admin/zonas-comunes */
export const COMMON_AREAS_ROUTES: Routes = [
  { path: '', title: 'Zonas comunes', data: { permission: 'common_areas.view' }, loadComponent: () => import('./pages/areas-list/areas-list.component').then((m) => m.AreasListComponent) },
  { path: 'reservas', title: 'Reservas', data: { permission: 'reservations.view' }, loadComponent: () => import('./pages/reservations-list/reservations-list.component').then((m) => m.ReservationsListComponent) },
  { path: 'calendario', title: 'Calendario de reservas', data: { permission: 'reservations.view' }, loadComponent: () => import('./pages/reservation-calendar/reservation-calendar.component').then((m) => m.ReservationCalendarComponent) },
  { path: ':id', title: 'Zona común', data: { permission: 'common_areas.view' }, loadComponent: () => import('./pages/area-detail/area-detail.component').then((m) => m.AreaDetailComponent) },
];
