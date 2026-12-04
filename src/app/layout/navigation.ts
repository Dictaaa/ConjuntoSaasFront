import { PermissionRequirement } from '../shared/models/permission';
import { FeatureKey } from '../shared/models/plan-feature';

/**
 * Menús de cada área. Un ítem se muestra solo si el usuario tiene el permiso (con varios basta uno)
 * y el plan incluye la funcionalidad. Deben coincidir con data.permission/feature de las rutas.
 */
export interface NavItem {
  label: string;
  icon: string; // Material Symbols
  link: string;
  permission?: PermissionRequirement;
  feature?: FeatureKey;
  /** routerLinkActive exacto (para las raíces de área) */
  exact?: boolean;
  /** Portal: aparece en la barra inferior del móvil (máx. 5) */
  primary?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export type NavFilter = (i: NavItem) => boolean;

/** Quita los ítems no permitidos y las secciones que quedan vacías. */
export const filterNav = (sections: readonly NavSection[], allowed: NavFilter): NavSection[] =>
  sections.map((s) => ({ ...s, items: s.items.filter(allowed) })).filter((s) => s.items.length > 0);

export const ADMIN_NAV: NavSection[] = [
  { items: [{ label: 'Inicio', icon: 'space_dashboard', link: '/admin', exact: true }] },
  {
    title: 'Operación',
    items: [
      { label: 'Propiedades', icon: 'apartment', link: '/admin/propiedades', permission: 'units.view' },
      { label: 'Personas', icon: 'group', link: '/admin/personas', permission: 'persons.view' },
      { label: 'Portería', icon: 'badge', link: '/admin/porteria', permission: ['visitors.view', 'access.view'] },
      { label: 'Zonas comunes', icon: 'deck', link: '/admin/zonas-comunes', permission: ['common_areas.view', 'reservations.view'] },
      { label: 'PQRS', icon: 'support_agent', link: '/admin/pqrs', permission: 'pqrs.view' },
      { label: 'Comunicados', icon: 'campaign', link: '/admin/comunicados', permission: 'announcements.view' },
    ],
  },
  {
    title: 'Finanzas',
    items: [
      { label: 'Resumen', icon: 'monitoring', link: '/admin/finanzas', permission: ['invoices.view', 'payments.view'], exact: true },
      { label: 'Facturas', icon: 'receipt_long', link: '/admin/finanzas/facturas', permission: 'invoices.view' },
      { label: 'Pagos', icon: 'payments', link: '/admin/finanzas/pagos', permission: 'payments.view' },
      { label: 'Cartera', icon: 'account_balance_wallet', link: '/admin/finanzas/cartera', permission: 'invoices.create' },
      { label: 'Conceptos y tarifas', icon: 'request_quote', link: '/admin/finanzas/conceptos', permission: 'invoices.view' },
      { label: 'Gastos', icon: 'shopping_cart', link: '/admin/finanzas/gastos', permission: 'expenses.view' },
    ],
  },
  {
    title: 'Gestión',
    items: [
      { label: 'Mantenimiento', icon: 'build', link: '/admin/mantenimiento', permission: 'maintenance.view', exact: true },
      { label: 'Órdenes de trabajo', icon: 'assignment', link: '/admin/mantenimiento/ordenes', permission: 'work_orders.view' },
      { label: 'Asambleas', icon: 'gavel', link: '/admin/asambleas', permission: 'assemblies.view', feature: 'assemblies' },
      { label: 'Documentos', icon: 'folder', link: '/admin/documentos', permission: 'documents.view' },
    ],
  },
  {
    title: 'Recursos humanos',
    items: [
      { label: 'Resumen', icon: 'groups', link: '/admin/rrhh', permission: ['employees.update', 'payroll.view'], exact: true },
      { label: 'Empleados', icon: 'engineering', link: '/admin/rrhh/empleados', permission: 'employees.view' },
      { label: 'Turnos', icon: 'calendar_month', link: '/admin/rrhh/turnos', permission: 'shifts.view' },
      { label: 'Asistencia', icon: 'how_to_reg', link: '/admin/rrhh/asistencia', permission: 'attendance.view' },
      { label: 'Permisos', icon: 'event_busy', link: '/admin/rrhh/permisos', permission: 'attendance.view' },
      { label: 'Tareas', icon: 'task_alt', link: '/admin/rrhh/tareas', permission: 'tasks.view' },
      { label: 'Nómina', icon: 'account_balance', link: '/admin/rrhh/nomina', permission: 'payroll.view', feature: 'payroll' },
    ],
  },
  {
    title: 'Configuración',
    items: [
      { label: 'Usuarios', icon: 'manage_accounts', link: '/admin/personas/usuarios', permission: 'users.view' },
      { label: 'Roles y permisos', icon: 'admin_panel_settings', link: '/admin/personas/roles', permission: 'roles.view' },
    ],
  },
  { items: [{ label: 'Centro de ayuda', icon: 'help_center', link: '/admin/ayuda' }] },
];

export const PLATFORM_NAV: NavSection[] = [
  {
    items: [
      { label: 'Resumen', icon: 'space_dashboard', link: '/platform', exact: true },
      { label: 'Empresas', icon: 'business', link: '/platform/empresas' },
      { label: 'Conjuntos', icon: 'apartment', link: '/platform/conjuntos' },
      { label: 'Planes', icon: 'sell', link: '/platform/planes' },
      { label: 'Suscripciones', icon: 'workspace_premium', link: '/platform/suscripciones' },
      { label: 'Usuarios', icon: 'manage_accounts', link: '/platform/usuarios' },
    ],
  },
];

export const PORTAL_NAV: NavItem[] = [
  { label: 'Inicio', icon: 'home', link: '/portal', exact: true, primary: true },
  { label: 'Pagos', icon: 'payments', link: '/portal/pagos', permission: 'invoices.view', primary: true },
  { label: 'Reservas', icon: 'event', link: '/portal/reservas', permission: 'reservations.view', primary: true },
  { label: 'Visitantes', icon: 'person_add', link: '/portal/visitantes', permission: 'visitors.view', primary: true },
  { label: 'PQRS', icon: 'forum', link: '/portal/pqrs', permission: 'pqrs.view', primary: true },
  { label: 'Comunicados', icon: 'campaign', link: '/portal/comunicados', permission: 'announcements.view' },
  { label: 'Asambleas', icon: 'gavel', link: '/portal/asambleas', permission: 'assemblies.view', feature: 'assemblies' },
  { label: 'Mi vivienda', icon: 'home_work', link: '/portal/mi-vivienda' },
  { label: 'Documentos', icon: 'folder', link: '/portal/documentos', permission: 'documents.view' },
  { label: 'Mapa', icon: 'map', link: '/portal/mapa', permission: 'map.view', feature: 'map_builder' },
  { label: 'Centro de ayuda', icon: 'help_center', link: '/portal/ayuda' },
];

export const GATE_ACTIONS: NavItem[] = [
  { label: 'Escanear QR', icon: 'qr_code_scanner', link: '/gate/escaner', permission: 'visitors.check_in' },
  { label: 'Registrar visita', icon: 'person_add', link: '/gate/visitas/nuevo', permission: 'visitors.create' },
  { label: 'Dentro ahora', icon: 'groups', link: '/gate/dentro', permission: 'visitors.check_in' },
  { label: 'Visitas', icon: 'badge', link: '/gate/visitas', permission: 'visitors.view', exact: true },
  { label: 'Alertas', icon: 'notification_important', link: '/gate/alertas', permission: 'access.view' },
  { label: 'Historial', icon: 'history', link: '/gate/historial', permission: 'access.view' },
];
