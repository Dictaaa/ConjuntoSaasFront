import { formatDate, formatMoney, formatNumber } from '../../shared/format/format';
import { DashShortcut, DashboardWidget } from '../dashboard/dashboard.models';
import { COMPANIES_BASE, COMPLEXES_BASE, PLANS_BASE, PLATFORM_USERS_BASE, SUBSCRIPTIONS_BASE } from './platform.resources';

const money = (v: unknown) => formatMoney(v);
const count = (v: unknown) => (v === null || v === undefined ? null : formatNumber(v, 0));

/** Por qué una suscripción requiere atención: sin servicio, en gracia, prueba por vencer o en mora. */
export function attentionOf(s: { status: string; live: boolean; trialEndsAt?: string | null; currentPeriodEnd?: string | null; serviceEndsAt?: string | null }) {
  if (!s.live) return { meta: `Sin servicio desde el ${formatDate(s.serviceEndsAt)}: el conjunto está en solo lectura`, badge: { label: 'Sin servicio', tone: 'danger' as const } };
  if (s.status === 'trialing') return { meta: `Prueba hasta ${formatDate(s.trialEndsAt)}`, badge: { label: 'Prueba por vencer', tone: 'info' as const } };
  if (s.currentPeriodEnd && new Date(s.currentPeriodEnd) < new Date()) {
    return { meta: `Periodo vencido el ${formatDate(s.currentPeriodEnd)}; servicio hasta el ${formatDate(s.serviceEndsAt)}`, badge: { label: 'En gracia', tone: 'warning' as const } };
  }
  return { meta: `En mora desde el periodo que terminó el ${formatDate(s.currentPeriodEnd)}`, badge: { label: 'En mora', tone: 'warning' as const } };
}

/** Resumen de la plataforma (GET /platform/dashboard): mismo componente que los tableros de los conjuntos. */
export const PLATFORM_WIDGETS: DashboardWidget[] = [
  {
    key: 'revenue', title: 'Ingresos recurrentes', icon: 'payments', link: SUBSCRIPTIONS_BASE, wide: true,
    stats: (b) => [
      { label: 'Ingreso mensual (MRR)', value: money(b.mrr), tone: 'success', hint: `Anual: ${money(b.arr)}` },
      { label: 'En riesgo (en mora)', value: money(b.atRisk), tone: Number(b.atRisk) > 0 ? 'warning' : 'neutral' },
    ],
    items: (b) => (b.byPlan ?? []).map((p: any) => ({ title: p.plan, meta: `${p.n} empresa(s) · ${money(p.mrr)} al mes`, link: PLANS_BASE })),
    empty: 'Aún no hay suscripciones vigentes.',
  },
  {
    key: 'tenants', title: 'Clientes', icon: 'business', link: COMPANIES_BASE,
    stats: (b) => [
      { label: 'Empresas', value: count(b.companies), hint: `${b.companiesActive} activa(s) · ${b.companiesOnboarding} en vinculación`, link: COMPANIES_BASE },
      { label: 'Conjuntos', value: count(b.complexes), hint: `${b.complexesActive} activo(s) · ${b.complexesOnboarding} en vinculación`, link: COMPLEXES_BASE },
      { label: 'Inmuebles registrados', value: count(b.units) },
    ],
  },
  {
    key: 'subscriptions', title: 'Suscripciones', icon: 'workspace_premium', link: SUBSCRIPTIONS_BASE,
    stats: (b) => [
      { label: 'Activas', value: count(b.active), tone: 'success' },
      { label: 'En prueba', value: count(b.trialing), tone: b.trialing ? 'info' : 'neutral' },
      { label: 'En mora', value: count(b.pastDue), tone: b.pastDue ? 'warning' : 'neutral' },
      { label: 'Suspendidas', value: count(b.suspended), tone: b.suspended ? 'danger' : 'neutral' },
      { label: 'Renuevan en 7 días', value: count(b.renewingSoon), tone: b.renewingSoon ? 'info' : 'neutral' },
      { label: 'En días de gracia', value: count(b.inGrace), tone: b.inGrace ? 'warning' : 'neutral', hint: 'Periodo vencido, aún con servicio' },
      { label: 'Sin servicio por vencimiento', value: count(b.withoutService), tone: b.withoutService ? 'danger' : 'neutral', hint: 'En solo lectura hasta renovar' },
    ],
  },
  {
    key: 'attention', title: 'Requieren atención', icon: 'notification_important',
    items: (b) => (b.items ?? []).map((s: any) => ({ title: s.company, link: [SUBSCRIPTIONS_BASE, s.id], ...attentionOf(s) })),
    empty: 'Ninguna prueba por vencer, pago en mora ni periodo vencido.',
  },
  {
    key: 'recent', title: 'Conjuntos recientes', icon: 'apartment', link: COMPLEXES_BASE,
    items: (b) => (b.items ?? []).map((c: any) => ({ title: c.name, meta: `${c.company} · ${formatDate(c.createdAt, 'relative')}`, link: [COMPLEXES_BASE, c.id],
      badge: c.status === 'onboarding' ? { label: 'En vinculación', tone: 'info' } : null })),
    empty: 'Aún no hay conjuntos.',
  },
  {
    key: 'users', title: 'Usuarios', icon: 'group', link: PLATFORM_USERS_BASE,
    stats: (b) => [
      { label: 'Activos', value: count(b.active) },
      { label: 'Sin activar', value: count(b.pending), tone: b.pending ? 'warning' : 'neutral' },
      { label: 'Nuevos (30 días)', value: count(b.newLast30) },
      { label: 'Superadministradores', value: count(b.admins) },
    ],
  },
];

export const PLATFORM_SHORTCUTS: DashShortcut[] = [
  { label: 'Nueva empresa', icon: 'add_business', link: `${COMPANIES_BASE}/nuevo` },
  { label: 'Nuevo conjunto', icon: 'add_home', link: `${COMPLEXES_BASE}/nuevo` },
];
