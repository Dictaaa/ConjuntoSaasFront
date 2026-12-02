import { Routes } from '@angular/router';

/** /admin/asambleas — el wrapper en app.routes exige el permiso y la funcionalidad 'assemblies' del plan. */
export const ASSEMBLIES_ROUTES: Routes = [
  { path: '', title: 'Asambleas', loadComponent: () => import('./pages/assemblies-list/assemblies-list.component').then((m) => m.AssembliesListComponent) },
  { path: ':id', title: 'Asamblea', loadComponent: () => import('./pages/assembly-detail/assembly-detail.component').then((m) => m.AssemblyDetailComponent) },
  { path: ':id/asistencia', title: 'Asistencia y quórum', loadComponent: () => import('./pages/attendance/attendance.component').then((m) => m.AttendanceComponent) },
  { path: ':id/votaciones', title: 'Votaciones', data: { permission: ['votings.view', 'assemblies.view'] }, loadComponent: () => import('./pages/voting/voting.component').then((m) => m.VotingComponent) },
  { path: ':id/acta', title: 'Acta', loadComponent: () => import('./pages/minutes/minutes.component').then((m) => m.MinutesComponent) },
];
