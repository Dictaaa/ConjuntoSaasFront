import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { formatMoney, formatNumber } from '../../../../shared/format/format';
import { isApiError } from '../../../../shared/models/api-error';

export interface PayrollEntryRow { id: string; employee: string; employeeCode: string; daysWorked: string; earningsTotal: string; deductionsTotal: string; netPay: string; status: string }
export interface PayrollItem { id: string; itemType: string; conceptCode: string; name: string; baseAmount: string | null; rate: string | null; amount: string }

export const ITEM_GROUPS: { type: string; label: string }[] = [
  { type: 'earning', label: 'Devengados' },
  { type: 'deduction', label: 'Deducciones' },
  { type: 'employer_contribution', label: 'Aportes del empleador' },
  { type: 'provision', label: 'Provisiones' },
];

/** Ítems de una liquidación agrupados por tipo, en el orden del desprendible. */
export function groupItems(items: PayrollItem[]): { type: string; label: string; items: PayrollItem[]; total: number }[] {
  return ITEM_GROUPS.map((g) => {
    const list = items.filter((i) => i.itemType === g.type);
    return { ...g, items: list, total: list.reduce((s, i) => s + Number(i.amount), 0) };
  }).filter((g) => g.items.length);
}

export const isManual = (i: Pick<PayrollItem, 'conceptCode'>) => i.conceptCode.startsWith('MANUAL_');

/**
 * Panel del detalle de la nómina: una fila por empleado; al abrirla, el desglose (devengados, deducciones, aportes,
 * provisiones) y, mientras no esté aprobada, los ajustes manuales (bonificaciones o descuentos autorizados).
 */
@Component({
  selector: 'app-payroll-entries-panel',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="card">
      <header class="card-header head">
        <h2>Liquidaciones</h2>
        <span class="muted">{{ entries().length }} empleado(s)</span>
      </header>
      @if (!entries().length) {
        <div class="card-body">
          <p class="muted">{{ row().status === 'draft' ? 'Usa "Liquidar" para calcular la nómina de los empleados con contrato en el periodo.' : 'Sin liquidaciones.' }}</p>
        </div>
      } @else {
        <div class="table-container">
          <table class="table">
            <thead><tr><th>Empleado</th><th class="end">Días</th><th class="end">Devengado</th><th class="end">Deducciones</th><th class="end">Neto</th></tr></thead>
            <tbody>
              @for (e of entries(); track e.id) {
                <tr class="clickable" [class.open]="openId() === e.id" (click)="toggle(e)" tabindex="0" (keydown.enter)="toggle(e)" [attr.aria-expanded]="openId() === e.id">
                  <td><strong>{{ e.employee }}</strong> <small class="muted">{{ e.employeeCode }}</small></td>
                  <td class="end">{{ num(e.daysWorked) }}</td>
                  <td class="end">{{ money(e.earningsTotal) }}</td>
                  <td class="end">{{ money(e.deductionsTotal) }}</td>
                  <td class="end"><strong>{{ money(e.netPay) }}</strong></td>
                </tr>
                @if (openId() === e.id) {
                  <tr>
                    <td colspan="5">
                      @if (!items()) {
                        <p class="muted">Cargando…</p>
                      } @else {
                        @for (g of groups(); track g.type) {
                          <h3>{{ g.label }} · {{ money(g.total) }}</h3>
                          <ul class="items">
                            @for (i of g.items; track i.id) {
                              <li>
                                <span>{{ i.name }}@if (i.rate) { <small class="muted"> · {{ pct(i.rate) }}</small> }</span>
                                <span class="item-end">
                                  {{ money(i.amount) }}
                                  @if (editable() && isManual(i)) {
                                    <button type="button" class="btn btn-ghost btn-sm" [disabled]="busy()" (click)="remove(e, i)" [attr.aria-label]="'Quitar ' + i.name">Quitar</button>
                                  }
                                </span>
                              </li>
                            }
                          </ul>
                        }
                        @if (editable()) {
                          <h3>Ajuste manual</h3>
                          <form class="inline-form" [formGroup]="manual" (ngSubmit)="add(e)">
                            <select class="form-control" formControlName="itemType" aria-label="Tipo de ajuste">
                              <option value="earning">Bonificación (devengado)</option>
                              <option value="deduction">Descuento autorizado</option>
                            </select>
                            <input class="form-control" formControlName="name" maxlength="150" placeholder="Concepto" aria-label="Concepto" />
                            <input class="form-control" formControlName="amount" inputmode="decimal" placeholder="Valor" aria-label="Valor" />
                            <button type="submit" class="btn btn-primary btn-sm" [disabled]="busy()">Agregar</button>
                          </form>
                          <p class="muted">Los descuentos requieren la autorización escrita del trabajador. Se conservan al volver a liquidar.</p>
                        }
                      }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styleUrl: '../hr-panels.scss',
})
export class PayrollEntriesPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly entries = computed<PayrollEntryRow[]>(() => this.row().entries ?? []);
  readonly openId = signal<string | null>(null);
  readonly items = signal<PayrollItem[] | null>(null);
  readonly groups = computed(() => groupItems(this.items() ?? []));
  readonly busy = signal(false);
  readonly editable = computed(() => ['draft', 'calculated'].includes(this.row().status) && this.perms.can('payroll.update') && !this.plan.isReadOnly());
  readonly isManual = isManual;

  readonly manual = new FormGroup({
    itemType: new FormControl('earning', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.maxLength(150)] }),
    amount: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)] }),
  });

  toggle(e: PayrollEntryRow): void {
    if (this.openId() === e.id) {
      this.openId.set(null);
      return;
    }
    this.openId.set(e.id);
    this.items.set(null);
    this.loadItems(e.id);
  }

  private loadItems(entryId: string): void {
    this.api.get<{ payrollEntryItems: PayrollItem[] }>(`/payroll-periods/${this.row().id}/entries/${entryId}`).subscribe({
      next: (d) => this.items.set(d.payrollEntryItems ?? []),
      error: () => this.items.set([]),
    });
  }

  add(e: PayrollEntryRow): void {
    if (this.manual.invalid || this.busy()) {
      this.manual.markAllAsTouched();
      return;
    }
    const v = this.manual.getRawValue();
    this.send(this.api.post<{ payrollEntryItems: PayrollItem[] }>(`/payroll-periods/${this.row().id}/entries/${e.id}/items`, { itemType: v.itemType, name: v.name.trim(), amount: Number(v.amount.replace(',', '.')) }), 'Ajuste agregado', () =>
      this.manual.reset({ itemType: v.itemType, name: '', amount: '' }),
    );
  }

  remove(e: PayrollEntryRow, i: PayrollItem): void {
    this.send(this.api.delete<{ payrollEntryItems: PayrollItem[] }>(`/payroll-periods/${this.row().id}/entries/${e.id}/items/${i.id}`), 'Ajuste quitado');
  }

  private send(req: ReturnType<ApiService['post']>, ok: string, after?: () => void): void {
    if (this.busy()) return;
    this.busy.set(true);
    req.subscribe({
      next: (d: any) => {
        this.busy.set(false);
        this.items.set(d?.payrollEntryItems ?? []);
        after?.();
        this.toast.success(ok);
        this.reload()(); // totales del periodo
      },
      error: (err) => {
        this.busy.set(false);
        if (isApiError(err) && err.status < 500 && err.status !== 403) this.toast.error(err.message);
      },
    });
  }

  money(v: unknown): string {
    return formatMoney(v);
  }

  num(v: unknown): string {
    return formatNumber(v, 1);
  }

  pct(v: unknown): string {
    const n = Number(v);
    return `${formatNumber(n <= 1 ? n * 100 : n, 3)} %`;
  }
}
