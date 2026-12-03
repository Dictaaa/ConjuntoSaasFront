import { ASSEMBLY_STATUSES, OCCUPANCY_STATUSES } from '../../shared/catalogs/labels';
import { formatDate, formatMoney, formatNumber } from '../../shared/format/format';
import { PlanUsage, planUsageRows } from '../../shared/models/plan-usage';
import { DashShortcut, DashboardWidget } from './dashboard.models';

const money = (v: unknown) => formatMoney(v);
const n = (v: unknown) => Number(v) || 0;
const count = (v: unknown) => (v === null || v === undefined ? null : formatNumber(v, 0));
const when = (v: unknown) => (v ? formatDate(v, 'datetime') : 'Sin fecha');

/** Tablas de la auditoría → texto. */
export const AUDIT_TABLES: Partial<Record<string, string>> = {
  invoices: 'Factura', payments: 'Pago', units: 'Inmueble', persons: 'Persona', memberships: 'Usuario', roles: 'Rol',
  expenses: 'Gasto', expense_payments: 'Egreso', visitors: 'Visitante', contracts: 'Contrato', employees: 'Empleado',
  assemblies: 'Asamblea', votings: 'Votación', budgets: 'Presupuesto', bank_accounts: 'Cuenta bancaria', complexes: 'Conjunto',
};
export const AUDIT_ACTIONS: Partial<Record<string, string>> = { INSERT: 'creó', UPDATE: 'modificó', DELETE: 'eliminó', insert: 'creó', update: 'modificó', delete: 'eliminó' };

/** Porcentaje entero de a sobre b (0 si b es 0). */
export const pctOf = (a: unknown, b: unknown) => (n(b) > 0 ? Math.round((n(a) / n(b)) * 100) : 0);

/** Inicio de la administración: un bloque por módulo, en este orden. El backend solo devuelve los que el usuario puede ver. */
export const ADMIN_WIDGETS: DashboardWidget[] = [
  {
    key: 'finance', title: 'Cartera y recaudo', icon: 'account_balance_wallet', link: '/admin/finanzas', wide: true,
    stats: (b) => [
      { label: 'Cartera total', value: money(b.totalBalance), link: '/admin/finanzas/cartera' },
      { label: 'Vencida', value: money(b.overdueBalance), tone: n(b.overdueBalance) > 0 ? 'danger' : 'success', hint: `${b.unitsInArrears} inmueble(s) en mora`, link: '/admin/finanzas/cartera' },
      { label: 'Más de 90 días', value: money(b.over90), tone: n(b.over90) > 0 ? 'warning' : 'neutral' },
      { label: 'Recaudado este mes', value: money(b.collectedThisMonth), tone: 'success', hint: `Facturado: ${money(b.billedThisMonth)}` },
      { label: 'Pagos por confirmar', value: count(b.pendingPayments), tone: b.pendingPayments ? 'warning' : 'neutral', link: '/admin/finanzas/pagos' },
      { label: 'Facturas en borrador', value: count(b.draftInvoices), tone: b.draftInvoices ? 'info' : 'neutral', link: '/admin/finanzas/facturas' },
    ],
  },
  {
    key: 'payables', title: 'Cuentas por pagar', icon: 'shopping_cart', link: '/admin/finanzas/gastos',
    stats: (b) => [
      { label: 'Por pagar', value: money(b.payable) },
      { label: 'Vencido', value: money(b.overdue), tone: n(b.overdue) > 0 ? 'danger' : 'neutral' },
      { label: 'Vence en 7 días', value: money(b.dueSoon), tone: n(b.dueSoon) > 0 ? 'warning' : 'neutral' },
      { label: 'Borradores', value: count(b.draftCount), tone: b.draftCount ? 'info' : 'neutral' },
    ],
  },
  {
    key: 'occupancy', title: 'Ocupación', icon: 'apartment', link: '/admin/propiedades',
    stats: (b) => [
      { label: 'Inmuebles', value: count(b.total) },
      { label: 'Ocupados', value: `${pctOf(b.occupied, b.total)} %`, hint: `${b.occupied} de ${b.total}`, tone: 'success' },
      { label: 'Desocupados', value: count(b.vacant), tone: b.vacant ? 'warning' : 'neutral' },
    ],
    items: (b) => Object.entries(b.byStatus ?? {}).sort(([, x], [, y]) => Number(y) - Number(x))
      .map(([k, v]) => ({ title: OCCUPANCY_STATUSES[k] ?? 'Sin definir', meta: `${v}` })),
  },
  {
    key: 'access', title: 'Portería hoy', icon: 'badge', link: '/admin/porteria/visitas',
    stats: (b) => [
      { label: 'Visitantes dentro', value: count(b.inside), link: '/admin/porteria/dentro' },
      { label: 'Llegaron hoy', value: count(b.arrivedToday) },
      { label: 'Esperados hoy', value: count(b.expectedToday) },
      { label: 'Alertas abiertas', value: count(b.openAlerts), tone: b.criticalAlerts ? 'danger' : b.openAlerts ? 'warning' : 'neutral',
        hint: b.criticalAlerts ? `${b.criticalAlerts} crítica(s)` : undefined, link: '/admin/porteria/alertas' },
    ],
  },
  {
    key: 'pqrs', title: 'PQRS', icon: 'forum', link: '/admin/pqrs',
    stats: (b) => [
      { label: 'Abiertas', value: count(b.open) },
      { label: 'Vencidas', value: count(b.overdue), tone: b.overdue ? 'danger' : 'neutral' },
      { label: 'Sin asignar', value: count(b.unassigned), tone: b.unassigned ? 'warning' : 'neutral' },
      { label: 'Nuevas (7 días)', value: count(b.newThisWeek) },
    ],
  },
  {
    key: 'reservations', title: 'Reservas', icon: 'event', link: '/admin/zonas-comunes/reservas',
    stats: (b) => [
      { label: 'Por aprobar', value: count(b.pending), tone: b.pending ? 'warning' : 'neutral' },
      { label: 'Hoy', value: count(b.today), link: '/admin/zonas-comunes/agenda' },
    ],
  },
  {
    key: 'maintenance', title: 'Mantenimiento', icon: 'build', link: '/admin/mantenimiento',
    stats: (b) => [
      { label: 'Órdenes abiertas', value: count(b.openOrders), link: '/admin/mantenimiento/ordenes' },
      { label: 'Urgentes', value: count(b.urgentOrders), tone: b.urgentOrders ? 'danger' : 'neutral' },
      { label: 'Atrasadas', value: count(b.lateOrders), tone: b.lateOrders ? 'warning' : 'neutral' },
      { label: 'Preventivos (7 días)', value: count(b.plansDueSoon), tone: b.plansDueSoon ? 'info' : 'neutral' },
    ],
  },
  {
    key: 'documents', title: 'Documentos', icon: 'folder', link: '/admin/documentos',
    stats: (b) => [
      { label: 'Por vencer', value: count(b.expiring), tone: b.expiring ? 'warning' : 'neutral' },
      { label: 'Vencidos', value: count(b.expired), tone: b.expired ? 'danger' : 'neutral' },
    ],
  },
  {
    key: 'hr', title: 'Personal', icon: 'groups', link: '/admin/rrhh',
    stats: (b) => [
      { label: 'Empleados', value: count(b.active) },
      { label: 'Ausentes hoy', value: count(b.absentToday) },
      { label: 'Permisos por decidir', value: count(b.pendingLeaves), tone: b.pendingLeaves ? 'warning' : 'neutral', link: '/admin/rrhh/permisos' },
    ],
  },
  {
    key: 'assembly', title: 'Próxima asamblea', icon: 'gavel', link: '/admin/asambleas',
    items: (b) => (b.next ? [{ title: b.next.title, meta: when(b.next.firstCallAt), link: ['/admin/asambleas', b.next.id],
      badge: { label: ASSEMBLY_STATUSES[b.next.status] ?? b.next.status, tone: b.next.status === 'in_progress' ? 'success' : 'info' } }] : []),
    empty: 'No hay asambleas programadas.',
  },
  {
    key: 'announcements', title: 'Últimos comunicados', icon: 'campaign', link: '/admin/comunicados',
    items: (b) => (b.latest ?? []).map((a: any) => ({ title: a.title, meta: a.publishedAt ? formatDate(a.publishedAt, 'relative') : null, link: ['/admin/comunicados', a.id],
      badge: a.priority === 'urgent' || a.priority === 'emergency' ? { label: 'Urgente', tone: 'danger' } : null })),
    empty: 'Aún no hay comunicados publicados.',
  },
  {
    key: 'activity', title: 'Actividad reciente', icon: 'history', wide: true,
    items: (b) => (b.latest ?? []).map((a: any) => ({
      title: `${a.userName ?? 'Sistema'} ${AUDIT_ACTIONS[a.action] ?? a.action} ${(AUDIT_TABLES[a.tableName] ?? a.tableName).toLowerCase()}`,
      meta: formatDate(a.createdAt, 'relative'),
    })),
    empty: 'Sin actividad registrada.',
  },
  {
    // Consumo del plan contratado por la empresa (suma de todos sus conjuntos)
    key: 'plan', title: 'Mi plan', icon: 'workspace_premium',
    stats: (b: PlanUsage) => planUsageRows(b).filter((r) => r.key !== 'complexes' || r.limit !== '1').map((r) => ({
      label: r.label, value: r.limit === 'Ilimitado' ? r.used : `${r.used} / ${r.limit}`, tone: r.tone,
      hint: r.tone === 'danger' ? 'Llegaste al límite del plan' : r.tone === 'warning' ? 'Cerca del límite del plan' : r.limit === 'Ilimitado' ? 'Sin límite' : `${r.percent} % usado`,
    })),
    items: (b: PlanUsage) => [{ title: b.plan ? `Plan ${b.plan.name}` : 'Sin plan vigente', meta: 'Los límites cuentan para toda la empresa administradora' }],
  }
];

export const ADMIN_SHORTCUTS: DashShortcut[] = [
  { label: 'Registrar pago', icon: 'payments', link: '/admin/finanzas/pagos/nuevo', permission: 'payments.create', writes: true },
  { label: 'Nuevo comunicado', icon: 'campaign', link: '/admin/comunicados/nuevo', permission: 'announcements.create', writes: true },
  { label: 'Registrar visita', icon: 'person_add', link: '/admin/porteria/visitas/nuevo', permission: 'visitors.create', writes: true },
];
