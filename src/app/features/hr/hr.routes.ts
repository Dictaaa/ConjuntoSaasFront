import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import {
  ATTENDANCE_RESOURCE,
  CONTRACTS_RESOURCE,
  EMPLOYEES_RESOURCE,
  EMPLOYEE_SHIFTS_RESOURCE,
  JOB_POSITIONS_RESOURCE,
  LEAVES_RESOURCE,
  NOVELTIES_RESOURCE,
  OVERTIME_RESOURCE,
  PAYROLL_RESOURCE,
  TASKS_RESOURCE,
  WORK_SHIFTS_RESOURCE,
} from './hr.resources';

/** /admin/rrhh — todo sale del motor CRUD (hr.resources.ts) salvo el resumen. */
export const HR_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Recursos humanos',
    data: { permission: ['employees.view', 'shifts.view', 'attendance.view', 'payroll.view', 'tasks.view'] },
    loadComponent: () => import('./pages/hr-dashboard/hr-dashboard.page').then((m) => m.HrDashboardPage),
  },
  { path: 'empleados', children: resourceRoutes(EMPLOYEES_RESOURCE) },
  { path: 'contratos', children: resourceRoutes(CONTRACTS_RESOURCE) },
  { path: 'turnos', children: resourceRoutes(EMPLOYEE_SHIFTS_RESOURCE) },
  { path: 'asistencia', children: resourceRoutes(ATTENDANCE_RESOURCE) },
  { path: 'permisos', children: resourceRoutes(LEAVES_RESOURCE) },
  { path: 'horas-extra', children: resourceRoutes(OVERTIME_RESOURCE) },
  { path: 'novedades', children: resourceRoutes(NOVELTIES_RESOURCE) },
  { path: 'tareas', children: resourceRoutes(TASKS_RESOURCE) },
  { path: 'nomina', children: resourceRoutes(PAYROLL_RESOURCE) },
  { path: 'cargos', children: resourceRoutes(JOB_POSITIONS_RESOURCE) },
  { path: 'horarios', children: resourceRoutes(WORK_SHIFTS_RESOURCE) },
];
