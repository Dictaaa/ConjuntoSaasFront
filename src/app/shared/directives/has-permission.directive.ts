import { Directive, TemplateRef, ViewContainerRef, effect, inject, input, untracked } from '@angular/core';
import { PermissionsService } from '../../core/context/permissions.service';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { PermissionRequirement } from '../models/permission';
import { FeatureKey } from '../models/plan-feature';

/**
 * Muestra el bloque solo si el usuario tiene el permiso (con varios, basta uno) y el plan incluye la funcionalidad.
 *   <button *appHasPermission="'invoices.create'">Nueva factura</button>
 *   <a *appHasPermission="['payroll.view', 'employees.update']; feature: 'payroll'">Nómina</a>
 * Solo oculta UI: la autorización real la hace el backend.
 */
@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  readonly appHasPermission = input<PermissionRequirement | null>(null);
  readonly appHasPermissionFeature = input<FeatureKey | null>(null);

  private shown = false;

  constructor() {
    effect(() => {
      const ok = this.perms.can(this.appHasPermission()) && this.plan.enabled(this.appHasPermissionFeature());
      untracked(() => {
        if (ok && !this.shown) this.vcr.createEmbeddedView(this.tpl);
        else if (!ok && this.shown) this.vcr.clear();
        this.shown = ok;
      });
    });
  }
}
