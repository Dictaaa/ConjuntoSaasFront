import { Injectable, computed, inject } from '@angular/core';
import { ComplexContextService } from './complex-context.service';
import { PermissionsService } from './permissions.service';
import { FeatureKey, subscriptionNotice } from '../../shared/models/plan-feature';

/** Funcionalidades del plan contratado y estado de la suscripción del conjunto activo. */
@Injectable({ providedIn: 'root' })
export class PlanFeaturesService {
  private readonly ctx = inject(ComplexContextService);
  private readonly perms = inject(PermissionsService);

  readonly subscription = computed(() => this.ctx.access()?.subscription ?? null);

  /** Suscripción no vigente: el backend rechaza escrituras con 402 (salvo superadmin). */
  readonly isReadOnly = computed(() => !!this.ctx.access() && !this.perms.isPlatformAdmin() && !this.subscription()?.isLive);

  /** Aviso de vencimiento para la administración (null = nada que avisar). Al superadministrador no se le avisa. */
  readonly notice = computed(() => (!this.ctx.access() || this.perms.isPlatformAdmin() ? null : subscriptionNotice(this.subscription())));

  /** true si el plan incluye la funcionalidad (o si no se pide ninguna). Reactivo. */
  enabled(key: FeatureKey | null | undefined): boolean {
    if (!key) return true;
    if (this.perms.isPlatformAdmin()) return true;
    return this.ctx.access()?.features[key]?.enabled === true;
  }

  limit(key: FeatureKey): number | null {
    return this.ctx.access()?.features[key]?.limit ?? null;
  }
}
