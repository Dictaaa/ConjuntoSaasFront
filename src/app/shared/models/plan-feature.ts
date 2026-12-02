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
}
