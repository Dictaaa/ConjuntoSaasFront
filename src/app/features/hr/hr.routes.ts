import { Routes } from '@angular/router';

/** /admin/rrhh */
export const HR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'empleados' },
  { path: 'empleados', title: 'Empleados', data: { permission: 'employees.view' }, loadComponent: () => import('./pages/employees-list/employees-list.component').then((m) => m.EmployeesListComponent) },
  { path: 'empleados/:id', title: 'Empleado', data: { permission: 'employees.view' }, loadComponent: () => import('./pages/employee-detail/employee-detail.component').then((m) => m.EmployeeDetailComponent) },
  { path: 'turnos', title: 'Turnos', data: { permission: 'shifts.view' }, loadComponent: () => import('./pages/shifts-calendar/shifts-calendar.component').then((m) => m.ShiftsCalendarComponent) },
  { path: 'asistencia', title: 'Asistencia', data: { permission: 'attendance.view' }, loadComponent: () => import('./pages/attendance-list/attendance-list.component').then((m) => m.AttendanceListComponent) },
  { path: 'contratos', title: 'Contratos laborales', data: { permission: 'employees.view' }, loadComponent: () => import('./pages/contracts-list/contracts-list.component').then((m) => m.ContractsListComponent) },
  { path: 'nomina', title: 'Nómina', data: { permission: 'payroll.view', feature: 'payroll' }, loadComponent: () => import('./pages/payroll-list/payroll-list.component').then((m) => m.PayrollListComponent) },
];
