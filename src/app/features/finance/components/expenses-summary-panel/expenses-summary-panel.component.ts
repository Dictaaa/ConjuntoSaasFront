import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { formatMoney } from '../../../../shared/format/format';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';

export interface ExpensesSummary {
  payable: string;
  overdue: string;
  dueSoon: string;
  draftCount: number;
  paidThisMonth: string;
  asOf: string;
}

/** Resumen de cuentas por pagar sobre el listado de gastos (GET /expenses/summary). Se actualiza cuando cambia el listado. */
@Component({
  selector: 'app-expenses-summary-panel',
  standalone: true,
  imports: [StatCardComponent],
  template: `
    <div class="stats">
      <app-stat-card label="Por pagar" icon="account_balance_wallet" [value]="money(s()?.payable)" [loading]="!s()" />
      <app-stat-card label="Vencido" icon="warning" [value]="money(s()?.overdue)" [tone]="+(s()?.overdue ?? 0) > 0 ? 'danger' : 'neutral'" [loading]="!s()" />
      <app-stat-card label="Vence en 7 días" icon="event_upcoming" [value]="money(s()?.dueSoon)" [tone]="+(s()?.dueSoon ?? 0) > 0 ? 'warning' : 'neutral'" [loading]="!s()" />
      <app-stat-card label="Pagado este mes" icon="payments" [value]="money(s()?.paidThisMonth)" tone="success" [loading]="!s()" />
      <app-stat-card label="Borradores por aprobar" icon="edit_note" [value]="s()?.draftCount ?? null" [tone]="(s()?.draftCount ?? 0) > 0 ? 'info' : 'neutral'" [loading]="!s()" />
    </div>
  `,
  styles: `.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr)); gap: var(--space-3); margin-bottom: var(--space-4); }`,
})
export class ExpensesSummaryPanelComponent {
  private readonly api = inject(ApiService);

  // ListPanelInputs
  readonly resource = input.required<ResourceConfig>();
  readonly rows = input.required<unknown[]>();

  readonly s = signal<ExpensesSummary | null>(null);

  constructor() {
    effect(() => {
      this.rows();
      untracked(() => this.api.get<ExpensesSummary>('/expenses/summary', undefined, { silent: true }).subscribe({ next: (s) => this.s.set(s), error: () => this.s.set(null) }));
    });
  }

  money(v: unknown): string | null {
    return v == null ? null : formatMoney(v);
  }
}
