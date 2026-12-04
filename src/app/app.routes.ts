import { Routes } from '@angular/router';
import { areaGuard, authGuard, permissionGuard, platformGuard } from './core/auth/auth.guard';

import { PublicLayoutComponent } from './features/public/layout/public-layout/public-layout.component';
import { HomeComponent } from './features/public/pages/home/home.component';
import { PricingComponent } from './features/public/pages/pricing/pricing.component';
import { ContactComponent } from './features/public/pages/contact/contact.component';
import { AuthLayoutComponent } from './layout/auth-layout/auth-layout.component';

/**
 * Permisos: `data.permission` (con varios basta uno) y `data.feature` (plan) los revisa permissionGuard
 * en cada ruta hija. Las rutas hijas de un módulo heredan el data del módulo salvo que lo sobrescriban.
 */
export const routes: Routes = [
  // ---------- Público ----------
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', component: HomeComponent, title: 'Software para propiedad horizontal' },
      { path: 'precios', component: PricingComponent, title: 'Precios' },
      { path: 'contacto', component: ContactComponent, title: 'Contacto' },
    ],
  },

  // ---------- Autenticación ----------
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      {
        path: 'login',
        title: 'Iniciar sesión',
        loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'forgot-password',
        title: 'Recuperar contraseña',
        loadComponent: () => import('./features/auth/pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
      },
      {
        path: 'reset-password',
        title: 'Nueva contraseña',
        loadComponent: () => import('./features/auth/pages/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
      },
      {
        path: 'cambiar-contrasena',
        title: 'Cambiar contraseña',
        canActivate: [authGuard],
        loadComponent: () => import('./features/auth/pages/change-password/change-password.component').then((m) => m.ChangePasswordComponent),
      },
      {
        path: 'seleccionar-conjunto',
        title: 'Elegir conjunto',
        canActivate: [authGuard],
        loadComponent: () => import('./features/select-complex/pages/complex-selection/complex-selection.component').then((m) => m.ComplexSelectionComponent),
      },
    ],
  },

  // ---------- Administración del conjunto ----------
  {
    path: 'admin',
    canActivate: [areaGuard('admin')],
    canActivateChild: [permissionGuard],
    data: { area: 'admin' },
    loadComponent: () => import('./layout/admin-shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', title: 'Inicio', loadComponent: () => import('./features/dashboard/pages/dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'propiedades', data: { permission: ['units.view', 'buildings.view'] }, loadChildren: () => import('./features/properties/properties.routes').then((m) => m.PROPERTIES_ROUTES) },
      { path: 'personas', data: { permission: ['persons.view', 'users.view', 'roles.view'] }, loadChildren: () => import('./features/people/people.routes').then((m) => m.PEOPLE_ROUTES) },
      { path: 'finanzas', data: { permission: ['invoices.view', 'payments.view', 'expenses.view'] }, loadChildren: () => import('./features/finance/finance.routes').then((m) => m.FINANCE_ROUTES) },
      { path: 'porteria', data: { permission: ['visitors.view', 'access.view'] }, loadChildren: () => import('./features/access/access.routes').then((m) => m.ACCESS_ADMIN_ROUTES) },
      { path: 'zonas-comunes', data: { permission: ['common_areas.view', 'reservations.view'] }, loadChildren: () => import('./features/common-areas/common-areas.routes').then((m) => m.COMMON_AREAS_ROUTES) },
      { path: 'comunicados', data: { permission: 'announcements.view' }, loadChildren: () => import('./features/communications/communications.routes').then((m) => m.COMMUNICATIONS_ROUTES) },
      { path: 'pqrs', data: { permission: 'pqrs.view' }, loadChildren: () => import('./features/pqrs/pqrs.routes').then((m) => m.PQRS_ROUTES) },
      { path: 'mantenimiento', data: { permission: ['maintenance.view', 'work_orders.view', 'assets.view'] }, loadChildren: () => import('./features/maintenance/maintenance.routes').then((m) => m.MAINTENANCE_ROUTES) },
      { path: 'documentos', data: { permission: 'documents.view' }, loadChildren: () => import('./features/documents/documents.routes').then((m) => m.DOCUMENTS_ROUTES) },
      { path: 'asambleas', data: { permission: ['assemblies.view', 'votings.view'], feature: 'assemblies' }, loadChildren: () => import('./features/assemblies/assemblies.routes').then((m) => m.ASSEMBLIES_ROUTES) },
      { path: 'rrhh', data: { permission: ['employees.view', 'shifts.view', 'attendance.view', 'payroll.view', 'tasks.view'] }, loadChildren: () => import('./features/hr/hr.routes').then((m) => m.HR_ROUTES) },
      { path: 'ayuda', loadChildren: () => import('./features/help/help.routes').then((m) => m.helpRoutes('admin')) },
      { path: 'notificaciones', title: 'Notificaciones', data: { area: 'admin' }, loadComponent: () => import('./features/communications/pages/notifications-inbox/notifications-inbox.page').then((m) => m.NotificationsInboxPage) },
    ],
  },

  // ---------- Portal de residentes y propietarios ----------
  {
    path: 'portal',
    canActivate: [areaGuard('portal')],
    canActivateChild: [permissionGuard],
    loadComponent: () => import('./layout/portal-shell/portal-shell.component').then((m) => m.PortalShellComponent),
    loadChildren: () => import('./features/portal/portal.routes').then((m) => m.PORTAL_ROUTES),
  },

  // ---------- Portería ----------
  {
    path: 'gate',
    canActivate: [areaGuard('gate')],
    canActivateChild: [permissionGuard],
    loadComponent: () => import('./layout/gate-shell/gate-shell.component').then((m) => m.GateShellComponent),
    loadChildren: () => import('./features/access/access.routes').then((m) => m.ACCESS_GATE_ROUTES),
  },

  // ---------- Consola de la plataforma (superadministrador) ----------
  {
    path: 'platform',
    canActivate: [platformGuard],
    data: { area: 'platform' },
    loadComponent: () => import('./layout/admin-shell/admin-shell.component').then((m) => m.AdminShellComponent),
    loadChildren: () => import('./features/platform/platform.routes').then((m) => m.PLATFORM_ROUTES),
  },

  { path: '**', redirectTo: '' },
];
