import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { WORK_ORDER_COST_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { CopCurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { ConfirmService } from '../../../../shared/ui/confirm-dialog/confirm.service';
import { WO_CLOSED } from '../../maintenance.constants';

interface Cost { id: string; costType: string; description: string; quantity: string; unitCost: string; totalCost: string | null }

/** Total de una línea (el backend lo calcula en una columna generada; si aún no llega, se estima). */
export const lineTotal = (c: Pick<Cost, 'quantity' | 'unitCost' | 'totalCost'>) =>
  c.totalCost != null ? Number(c.totalCost) : Number(c.quantity ?? 1) * Number(c.unitCost ?? 0);

/** Panel del detalle de la orden (solo administración): costos reales frente a estimado y presupuesto. */
@Component({
  selector: 'app-work-order-costs-panel',
  standalone: true,
  imports: [ReactiveFormsModule, CopCurrencyPipe],
  templateUrl: './work-order-costs-panel.component.html',
  styleUrl: '../maintenance-panels.scss',
})
export class WorkOrderCostsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly types: Partial<Record<string, string>> = WORK_ORDER_COST_TYPES;
  readonly typeKeys = Object.keys(WORK_ORDER_COST_TYPES);
  readonly lineTotal = lineTotal;
  readonly saving = signal(false);

  readonly costs = computed<Cost[]>(() => this.row().workOrderCosts ?? []);
  readonly canEdit = computed(() => !this.plan.isReadOnly() && this.perms.can('work_orders.assign') && !WO_CLOSED.includes(this.row().status));

  readonly form = new FormGroup({
    costType: new FormControl('material', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(255)] }),
    quantity: new FormControl('1', { nonNullable: true, validators: [Validators.required, Validators.min(0.001)] }),
    unitCost: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
  });

  add(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const num = (s: string) => Number(String(s).replace(',', '.'));
    this.saving.set(true);
    this.api
      .post(`/work-orders/${this.row().id}/costs`, { costType: v.costType, description: v.description.trim(), quantity: num(v.quantity), unitCost: num(v.unitCost) })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset();
          this.reload()();
        },
        error: (e) => {
          this.saving.set(false);
          if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
        },
      });
  }

  async remove(c: Cost): Promise<void> {
    const ok = await this.confirm.ask({ title: '¿Quitar este costo?', message: c.description, confirmLabel: 'Quitar', tone: 'danger' });
    if (!ok) return;
    this.api.delete(`/work-orders/${this.row().id}/costs/${c.id}`).subscribe({
      next: () => this.reload()(),
      error: (e) => isApiError(e) && e.status < 500 && e.status !== 403 && this.toast.error(e.message),
    });
  }
}
