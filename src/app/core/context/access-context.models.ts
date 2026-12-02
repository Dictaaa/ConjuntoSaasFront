import { PermissionCode } from '../../shared/models/permission';
import { FeatureKey, PlanFeatureState, SubscriptionInfo } from '../../shared/models/plan-feature';

/** Respuesta de GET /context para el conjunto activo. */
export interface AccessContext {
  complexId: string;
  companyId: string;
  roles: string[];
  permissions: PermissionCode[];
  isPlatformAdmin: boolean;
  timezone: string | null;
  subscription: SubscriptionInfo | null;
  features: Record<FeatureKey, PlanFeatureState>;
}
