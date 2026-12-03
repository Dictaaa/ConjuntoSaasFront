import { ASSEMBLY_STATUSES, RESERVATION_STATUSES } from '../../shared/catalogs/labels';
import { formatDate, formatMoney, formatNumber } from '../../shared/format/format';
import { DashShortcut, DashboardResponse, DashboardWidget } from '../dashboard/dashboard.models';

const money = (v: unknown) => formatMoney(v);
const n = (v: unknown) => Number(v) || 0;
const count = (v: unknown) => (v === null || v === undefined ? null : formatNumber(v, 0));

/** Inicio del portal: lo del residente o propietario en sus viviendas. */
export const PORTAL_WIDGETS: DashboardWidget[] = [
  {
    key: 'account', title: 'Mi estado de cuenta', icon: 'account_balance_wallet', link: '/portal/pagos', wide: true,
    stats: (b) => [
      { label: 'Saldo pendiente', value: money(b.totalBalance), tone: n(b.totalBalance) > 0 ? 'warning' : 'success', link: '/portal/pagos' },
      { label: 'Vencido', value: money(b.overdueBalance), tone: n(b.overdueBalance) > 0 ? 'danger' : 'neutral' },
      { label: 'Saldo a favor', value: n(b.creditBalance) > 0 ? money(b.creditBalance) : null, tone: 'success' },
    ],
    items: (b) => (b.nextInvoice ? [{
      title: `Próximo vencimiento: ${b.nextInvoice.invoiceNumber} (${b.nextInvoice.unitCode})`,
      meta: `${money(b.nextInvoice.balance)} · ${formatDate(b.nextInvoice.dueDate)}`, link: '/portal/pagos',
    }] : []),
    empty: 'Estás al día.',
  },
  {
    key: 'reservations', title: 'Mis reservas', icon: 'event', link: '/portal/reservas',
    items: (b) => (b.upcoming ?? []).map((r: any) => ({ title: r.areaName, meta: formatDate(r.startsAt, 'datetime'), link: ['/portal/reservas', r.id],
      badge: { label: RESERVATION_STATUSES[r.status] ?? r.status, tone: r.status === 'pending' ? 'warning' : 'success' } })),
    empty: 'No tienes reservas próximas.',
  },
  {
    key: 'visits', title: 'Mis visitantes', icon: 'person_add', link: '/portal/visitantes',
    stats: (b) => [
      { label: 'Dentro del conjunto', value: count(b.inside) },
      { label: 'Autorizados', value: count(b.authorized), tone: b.authorized ? 'info' : 'neutral' },
    ],
  },
  {
    key: 'packages', title: 'Correspondencia', icon: 'package_2',
    stats: (b) => [{ label: 'Por reclamar en portería', value: count(b.waiting), tone: b.waiting ? 'warning' : 'neutral' }],
  },
  {
    key: 'pqrs', title: 'Mis solicitudes', icon: 'forum', link: '/portal/pqrs',
    stats: (b) => [
      { label: 'Abiertas', value: count(b.open) },
      { label: 'Esperan tu respuesta', value: count(b.waitingMe), tone: b.waitingMe ? 'warning' : 'neutral' },
    ],
  },
  {
    key: 'assembly', title: 'Asamblea', icon: 'gavel', link: '/portal/asambleas',
    items: (b) => (b.next ? [{ title: b.next.title, meta: b.next.firstCallAt ? formatDate(b.next.firstCallAt, 'datetime') : null, link: ['/portal/asambleas', b.next.id],
      badge: { label: ASSEMBLY_STATUSES[b.next.status] ?? b.next.status, tone: b.next.status === 'in_progress' ? 'success' : 'info' } }] : []),
    empty: 'No hay asambleas convocadas.',
  },
  {
    key: 'announcements', title: 'Comunicados', icon: 'campaign', link: '/portal/comunicados', wide: true,
    items: (b) => (b.latest ?? []).map((a: any) => ({ title: a.title, meta: a.publishedAt ? formatDate(a.publishedAt, 'relative') : null, link: ['/portal/comunicados', a.id],
      badge: a.priority === 'urgent' || a.priority === 'emergency' ? { label: 'Urgente', tone: 'danger' } : null })),
    empty: 'No tienes comunicados.',
  },
];

export const PORTAL_SHORTCUTS: DashShortcut[] = [
  { label: 'Autorizar visita', icon: 'person_add', link: '/portal/visitantes/nuevo', permission: 'visitors.create', writes: true },
  { label: 'Reservar', icon: 'event', link: '/portal/reservas/nuevo', permission: 'reservations.create', writes: true },
  { label: 'Nueva PQRS', icon: 'forum', link: '/portal/pqrs/nuevo', permission: 'pqrs.create', writes: true },
];

/** Aviso si la cuenta aún no está asociada a ninguna vivienda (lo hace la administración). */
export const portalIntro = (r: DashboardResponse): string | null =>
  r.unitCount === 0 ? 'Tu cuenta aún no está asociada a una vivienda. Pide a la administración que te registre como propietario o residente.' : null;
