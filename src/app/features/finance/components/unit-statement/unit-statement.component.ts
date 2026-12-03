import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { INVOICE_TYPES, PAYMENT_METHODS } from '../../../../shared/catalogs/labels';
import { CopCurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

/** Respuesta de GET /finance/units/:id/statement (la cartera viene de una vista SQL: snake_case). */
export interface UnitStatement {
  unitId: string;
  receivable: {
    unit_code: string;
    open_invoices: string;
    total_balance: string;
    current_balance: string;
    overdue_balance: string;
    oldest_overdue_date: string | null;
  } | null;
  creditBalance: string;
  openInvoices: { id: string; invoiceNumber: string; invoiceType: string; status: string; dueDate: string; total: string; balance: string }[];
  recentPayments: { id: string; receiptNumber: string; paymentDate: string; amount: string; paymentMethod: string }[];
}

/**
 * Estado de cuenta de un inmueble: saldos, facturas abiertas y últimos pagos.
 * Se usa en la página /admin/finanzas/estado-cuenta/:unitId y como panel del detalle del inmueble.
 */
@Component({
  selector: 'app-unit-statement',
  standalone: true,
  imports: [RouterLink, StatCardComponent, StatusBadgeComponent, EmptyStateComponent, LoadingComponent, CopCurrencyPipe, DateTimePipe],
  templateUrl: './unit-statement.component.html',
  styleUrl: './unit-statement.component.scss',
})
export class UnitStatementComponent {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  readonly unitId = input.required<string>();
  /** En el panel del inmueble: menos detalle y link al estado de cuenta completo. */
  readonly compact = input(false);
  /** En el portal: sin enlaces a la administración ni "Registrar pago". */
  readonly portal = input(false);

  readonly data = signal<UnitStatement | null>(null);
  readonly error = signal(false);
  readonly invoiceTypes: Partial<Record<string, string>> = INVOICE_TYPES;
  readonly methods: Partial<Record<string, string>> = PAYMENT_METHODS;
  // Ruta fija (no se importa finance.resources para no arrastrar toda la configuración a Propiedades).
  readonly base = '/admin/finanzas';

  readonly canPay = computed(() => !this.portal() && !this.plan.isReadOnly() && this.perms.can('payments.create'));
  readonly canSeeInvoices = computed(() => !this.portal() && this.perms.can('invoices.view'));
  readonly canSeePayments = computed(() => !this.portal() && this.perms.can('payments.view'));
  readonly overdue = computed(() => Number(this.data()?.receivable?.overdue_balance ?? 0));
  readonly credit = computed(() => Number(this.data()?.creditBalance ?? 0));

  constructor() {
    effect(() => {
      const id = this.unitId();
      untracked(() => this.load(id));
    });
  }

  load(id = this.unitId()): void {
    this.error.set(false);
    this.data.set(null);
    this.api.get<UnitStatement>(`/finance/units/${id}/statement`).subscribe({
      next: (d) => this.data.set(d),
      error: () => this.error.set(true),
    });
  }
}
