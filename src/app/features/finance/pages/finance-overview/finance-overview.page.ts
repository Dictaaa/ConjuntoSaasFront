import { Component, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ResourceActionsComponent } from '../../../../shared/crud/resource-actions/resource-actions.component';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { formatMoney } from '../../../../shared/format/format';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { FINANCE_BASE, FINANCE_TABS, INVOICES_RESOURCE } from '../../finance.resources';

interface ReceivableRow { total_balance: string; overdue_balance: string; overdue_over_90: string }

/**
 * /admin/finanzas — resumen: cartera (si puede verla), pagos por confirmar y borradores por emitir.
 * Cada indicador se pide solo si el usuario tiene el permiso del endpoint.
 */
@Component({
  selector: 'app-finance-overview',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ResourceTabsComponent, StatCardComponent, ResourceActionsComponent],
  templateUrl: './finance-overview.page.html',
  styleUrl: './finance-overview.page.scss',
})
export class FinanceOverviewPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  readonly base = FINANCE_BASE;
  readonly tabs = FINANCE_TABS;
  readonly invoices = INVOICES_RESOURCE;

  readonly canReceivables = computed(() => this.perms.can('invoices.create'));
  readonly canInvoices = computed(() => this.perms.can('invoices.view'));
  readonly canPayments = computed(() => this.perms.can('payments.view'));
  readonly canRegisterPayment = computed(() => !this.plan.isReadOnly() && this.perms.can('payments.create'));

  readonly receivables = signal<ReceivableRow[] | null>(null);
  readonly pendingPayments = signal<number | null>(null);
  readonly draftInvoices = signal<number | null>(null);
  readonly overdueInvoices = signal<number | null>(null);

  readonly totalBalance = computed(() => this.sum('total_balance'));
  readonly overdueBalance = computed(() => this.sum('overdue_balance'));
  readonly over90 = computed(() => this.sum('overdue_over_90'));
  readonly unitsInArrears = computed(() => this.receivables()?.filter((r) => Number(r.overdue_balance) > 0).length ?? null);

  readonly money = (v: number | null) => (v === null ? null : formatMoney(v));

  ngOnInit(): void {
    if (this.canReceivables()) {
      this.api.get<ReceivableRow[]>('/finance/receivables').subscribe({ next: (r) => this.receivables.set(r), error: () => this.receivables.set([]) });
    }
    if (this.canPayments()) this.count('/payments', { status: 'pending' }, this.pendingPayments);
    if (this.canInvoices()) {
      this.count('/invoices', { status: 'draft' }, this.draftInvoices);
      this.count('/invoices', { status: 'overdue' }, this.overdueInvoices);
    }
  }

  private sum(key: keyof ReceivableRow): number | null {
    const rows = this.receivables();
    return rows ? rows.reduce((s, r) => s + (Number(r[key]) || 0), 0) : null;
  }

  /** Solo interesa meta.total: se pide una fila. */
  private count(path: string, params: Record<string, string>, target: WritableSignal<number | null>): void {
    this.api.list(path, { ...params, page: 1, limit: 1 }).subscribe({ next: (p) => target.set(p.meta.total), error: () => target.set(0) });
  }
}
