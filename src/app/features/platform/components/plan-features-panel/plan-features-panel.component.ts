import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';

export interface PlanFeature {
  featureKey: string;
  name: string;
  module: string | null;
  description: string | null;
  isEnabled: boolean;
  limitValue: number | null;
}

/** Cuerpo de PUT /platform/plans/:id/features a partir de lo marcado. */
export const featuresPayload = (items: PlanFeature[]) => ({
  features: items.map((f) => ({ featureKey: f.featureKey, isEnabled: f.isEnabled, limitValue: f.limitValue === null || (f.limitValue as unknown) === '' ? null : Number(f.limitValue) })),
});

/** Funcionalidades del plan (row.features: todo el catálogo con lo que el plan incluye). Lo que se quita deja de estar disponible en los conjuntos del plan. */
@Component({
  selector: 'app-plan-features-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="card">
      <header class="card-header head">
        <h2>Funcionalidades incluidas</h2>
        <small class="muted">{{ enabledCount() }} de {{ items().length }}</small>
      </header>
      <div class="card-body">
        <ul class="rows">
          @for (f of items(); track f.featureKey) {
            <li>
              <label class="check grow">
                <input type="checkbox" [ngModel]="f.isEnabled" (ngModelChange)="set(f, 'isEnabled', $event)" />
                <span>{{ f.name }}<small>{{ f.description ?? f.featureKey }}</small></span>
              </label>
              <input type="number" class="form-control limit" min="0" placeholder="Sin límite" [attr.aria-label]="'Límite de ' + f.name"
                [disabled]="!f.isEnabled" [ngModel]="f.limitValue" (ngModelChange)="set(f, 'limitValue', $event)" />
            </li>
          }
        </ul>
        @if (dirty()) {
          <div class="buttons">
            <button type="button" class="btn btn-ghost" (click)="reset()">Descartar</button>
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save()">{{ saving() ? 'Guardando…' : 'Guardar funcionalidades' }}</button>
          </div>
        }
      </div>
    </section>
  `,
  styleUrl: '../platform-panels.scss',
})
export class PlanFeaturesPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly items = signal<PlanFeature[]>([]);
  readonly dirty = signal(false);
  readonly saving = signal(false);
  readonly enabledCount = computed(() => this.items().filter((f) => f.isEnabled).length);

  constructor() {
    effect(() => {
      const row = this.row();
      untracked(() => this.reset(row));
    });
  }

  reset(row = this.row()): void {
    this.items.set((row.features ?? []).map((f: PlanFeature) => ({ ...f })));
    this.dirty.set(false);
  }

  set(f: PlanFeature, key: 'isEnabled' | 'limitValue', value: unknown): void {
    this.items.update((list) => list.map((x) => (x.featureKey === f.featureKey ? { ...x, [key]: value } : x)));
    this.dirty.set(true);
  }

  save(): void {
    this.saving.set(true);
    this.api.put(`${this.resource().endpoint}/${this.row().id}/features`, featuresPayload(this.items())).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Funcionalidades del plan guardadas');
        this.reload()();
      },
      error: () => this.saving.set(false),
    });
  }
}
