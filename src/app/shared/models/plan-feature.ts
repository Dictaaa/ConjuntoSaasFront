import { formatDate } from '../format/format';

/** feature_key de la tabla `features` (ej. 'assemblies', 'payroll', 'map_builder', 'online_payments'). */
export type FeatureKey = string;

export interface PlanFeatureState {
  enabled: boolean;
  limit: number | null;
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'suspended' | 'canceled' | 'expired';

export interface SubscriptionInfo {
  status: SubscriptionStatus;
  /** trialing/active/past_due: se puede escribir. Si es false el conjunto queda en solo lectura (402). */
  isLive: boolean;
  planCode: string;
  planName: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  /** Hasta cuándo da servicio: fin de la prueba, o fin del periodo + días de gracia (backend: core/subscription.js). */
  serviceEndsAt?: string | null;
  /** El periodo pagado ya venció y corren los días de gracia. */
  inGrace?: boolean;
  daysLeft?: number | null;
  graceDays?: number;
}

export interface SubscriptionNotice { tone: 'info' | 'warning' | 'danger'; icon: string; text: string }

const days = (n: number) => (n === 1 ? '1 día' : `${n} días`);

/** Aviso para la administración: prueba o periodo por vencer, días de gracia, o solo lectura. null = nada que avisar. */
export function subscriptionNotice(s: SubscriptionInfo | null | undefined, soonDays = 7): SubscriptionNotice | null {
  if (!s) return { tone: 'danger', icon: 'lock', text: 'El conjunto no tiene una suscripción vigente: puedes consultar la información, pero no hacer cambios.' };
  if (!s.isLive) {
    const expired = ['trialing', 'active', 'past_due'].includes(s.status) && s.serviceEndsAt;
    return { tone: 'danger', icon: 'lock', text: expired
      ? `${s.status === 'trialing' ? 'La prueba gratis terminó' : 'El servicio venció'} el ${formatDate(s.serviceEndsAt)}: puedes consultar la información, pero no hacer cambios hasta renovar.`
      : 'La suscripción del conjunto no está vigente: puedes consultar la información, pero no hacer cambios.' };
  }
  const left = s.daysLeft ?? null;
  if (s.inGrace) {
    return { tone: 'warning', icon: 'hourglass_top', text: `El periodo pagado venció el ${formatDate(s.currentPeriodEnd)}. Quedan ${days(left ?? 0)} de gracia (hasta el ${formatDate(s.serviceEndsAt)}) para renovar antes de quedar en solo lectura.` };
  }
  if (s.status === 'trialing' && left !== null && left <= soonDays) {
    return { tone: 'info', icon: 'schedule', text: `Tu prueba gratis termina en ${days(left)} (${formatDate(s.serviceEndsAt)}). Para seguir haciendo cambios, contrata un plan.` };
  }
  if (s.status !== 'trialing' && s.currentPeriodEnd) {
    const toPeriodEnd = Math.ceil((new Date(s.currentPeriodEnd).getTime() - Date.now()) / 86_400_000);
    if (toPeriodEnd >= 0 && toPeriodEnd <= soonDays) return { tone: 'info', icon: 'event', text: `Tu periodo vence el ${formatDate(s.currentPeriodEnd)}. Recuerda renovarlo.` };
  }
  return null;
}
