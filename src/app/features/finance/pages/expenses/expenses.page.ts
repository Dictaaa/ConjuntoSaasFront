import { Component } from '@angular/core';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { FINANCE_TABS } from '../../finance.resources';

/** Gastos del conjunto. El backend aún no expone /expenses (Fase 4): cuando exista, será un ResourceConfig más. */
@Component({
  selector: 'app-expenses-page',
  standalone: true,
  imports: [PageHeaderComponent, ResourceTabsComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Gastos" subtitle="Pagos a proveedores, nómina y servicios del conjunto" />
    <app-resource-tabs [tabs]="tabs" />
    <div class="card">
      <app-empty-state icon="request_quote" title="Disponible próximamente"
        message="El registro de gastos necesita los endpoints de gastos y cuentas por pagar en el backend." />
    </div>
  `,
})
export class ExpensesPage {
  readonly tabs = FINANCE_TABS;
}
