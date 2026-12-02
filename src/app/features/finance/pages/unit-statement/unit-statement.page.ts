import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { UnitStatementComponent } from '../../components/unit-statement/unit-statement.component';
import { FINANCE_BASE } from '../../finance.resources';

/** /admin/finanzas/estado-cuenta/:unitId */
@Component({
  selector: 'app-unit-statement-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, UnitStatementComponent],
  template: `
    <app-page-header
      title="Estado de cuenta"
      [subtitle]="unitCode() ? 'Inmueble ' + unitCode() : null"
      [breadcrumbs]="[{ label: 'Finanzas', link: base }, { label: 'Cartera', link: base + '/cartera' }, { label: unitCode() ?? 'Inmueble' }]"
    >
      @if (canPay()) {
        <a class="btn btn-primary" [routerLink]="[base, 'pagos', 'nuevo']" [queryParams]="{ unitId: unitId() }">Registrar pago</a>
      }
    </app-page-header>
    <app-unit-statement [unitId]="unitId()" />
  `,
})
export class UnitStatementPage {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  /** Parámetro de ruta :unitId (withComponentInputBinding). */
  readonly unitId = input.required<string>();
  readonly unitCode = signal<string | null>(null);
  readonly base = FINANCE_BASE;
  readonly canPay = computed(() => !this.plan.isReadOnly() && this.perms.can('payments.create'));

  constructor() {
    effect(() => {
      const id = this.unitId();
      untracked(() => {
        this.unitCode.set(null);
        if (!this.perms.can('units.view')) return;
        this.api.get<{ code: string }>(`/units/${id}`).subscribe({ next: (u) => this.unitCode.set(u.code), error: () => undefined });
      });
    });
  }
}
