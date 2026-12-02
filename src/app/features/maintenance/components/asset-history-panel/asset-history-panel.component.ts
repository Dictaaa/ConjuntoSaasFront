import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { WORK_ORDER_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { CopCurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

/** Fila de la vista v_asset_intervention_history (llega en snake_case). */
interface Intervention {
  work_order_id: string;
  order_number: string;
  order_type: string;
  title: string;
  status: string;
  completed_at: string | null;
  final_cost: string | null;
  provider_name: string | null;
}

interface History {
  interventions: Intervention[];
  summary: { total: number; completed: number; totalCost: string; preventive: number; corrective: number };
}

/** Panel del detalle del equipo: hoja de vida (órdenes de trabajo con su costo). */
@Component({
  selector: 'app-asset-history-panel',
  standalone: true,
  imports: [RouterLink, CopCurrencyPipe, DateTimePipe, EmptyStateComponent, LoadingComponent, StatusBadgeComponent],
  template: `
    <section class="card">
      <header class="card-header"><h2>Hoja de vida</h2></header>
      @if (error()) {
        <app-empty-state icon="error" tone="danger" title="No se pudo cargar el historial" [compact]="true">
          <button type="button" class="btn btn-outline btn-sm" (click)="load()">Reintentar</button>
        </app-empty-state>
      } @else if (!data()) {
        <app-loading variant="skeleton" [rows]="3" />
      } @else if (!data()!.interventions.length) {
        <app-empty-state icon="history" title="Sin intervenciones registradas" [compact]="true" />
      } @else {
        <div class="card-body">
          <dl class="figures">
            <div><dt>Órdenes</dt><dd>{{ data()!.summary.total }}</dd></div>
            <div><dt>Preventivas</dt><dd>{{ data()!.summary.preventive }}</dd></div>
            <div><dt>Correctivas</dt><dd>{{ data()!.summary.corrective }}</dd></div>
            <div><dt>Costo acumulado</dt><dd>{{ data()!.summary.totalCost | cop }}</dd></div>
          </dl>
        </div>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr><th>Orden</th><th>Tipo</th><th>Trabajo</th><th>Completada</th><th>Estado</th><th class="end">Costo</th></tr>
            </thead>
            <tbody>
              @for (i of data()!.interventions; track i.work_order_id) {
                <tr>
                  <td><a [routerLink]="[ordersPath, i.work_order_id]">{{ i.order_number }}</a></td>
                  <td>{{ types[i.order_type] ?? i.order_type }}</td>
                  <td>{{ i.title }}@if (i.provider_name) { <small class="muted"> · {{ i.provider_name }}</small> }</td>
                  <td>{{ i.completed_at ? (i.completed_at | dateTime) : '—' }}</td>
                  <td><app-status-badge [status]="i.status" domain="wo" /></td>
                  <td class="end">{{ i.final_cost != null ? (i.final_cost | cop) : '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styleUrl: '../maintenance-panels.scss',
})
export class AssetHistoryPanelComponent {
  private readonly api = inject(ApiService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly ordersPath = '/admin/mantenimiento/ordenes';
  readonly types: Partial<Record<string, string>> = WORK_ORDER_TYPES;
  readonly data = signal<History | null>(null);
  readonly error = signal(false);

  constructor() {
    effect(() => {
      const id = this.row().id;
      untracked(() => this.load(id));
    });
  }

  load(id: string = this.row().id): void {
    this.error.set(false);
    this.data.set(null);
    this.api.get<History>(`/assets/${id}/history`).subscribe({ next: (d) => this.data.set(d), error: () => this.error.set(true) });
  }
}
