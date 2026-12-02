import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { ConfirmService } from '../../../../shared/ui/confirm-dialog/confirm.service';

interface Blackout { id: string; startsAt: string; endsAt: string; reason: string | null }

/** Panel del detalle de la zona: cierres programados (mantenimiento, eventos del conjunto). */
@Component({
  selector: 'app-area-blackouts-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe],
  templateUrl: './area-blackouts-panel.component.html',
  styleUrl: '../area-panels.scss',
})
export class AreaBlackoutsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly items = signal<Blackout[] | null>(null);
  readonly adding = signal(false);
  readonly saving = signal(false);
  readonly canEdit = computed(() => !this.plan.isReadOnly() && this.perms.can('common_areas.update'));
  /** Solo los cierres que no han terminado. */
  readonly upcoming = computed(() => (this.items() ?? []).filter((b) => new Date(b.endsAt).getTime() > Date.now()));

  readonly form = new FormGroup({
    startsAt: new FormControl('', { nonNullable: true, validators: Validators.required }),
    endsAt: new FormControl('', { nonNullable: true, validators: Validators.required }),
    reason: new FormControl('', { nonNullable: true, validators: Validators.maxLength(255) }),
  });

  constructor() {
    effect(() => {
      const id = this.row().id;
      untracked(() => this.load(id));
    });
  }

  load(id = this.row().id): void {
    this.api.get<Blackout[]>(`/common-areas/${id}/blackouts`).subscribe({ next: (b) => this.items.set(b), error: () => this.items.set([]) });
  }

  add(): void {
    const v = this.form.getRawValue();
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    if (new Date(v.endsAt) <= new Date(v.startsAt)) {
      this.toast.error('El fin del cierre debe ser posterior al inicio');
      return;
    }
    this.saving.set(true);
    const body = { startsAt: new Date(v.startsAt).toISOString(), endsAt: new Date(v.endsAt).toISOString(), reason: v.reason.trim() || null };
    this.api.post(`/common-areas/${this.row().id}/blackouts`, body).subscribe({
      next: () => {
        this.saving.set(false);
        this.adding.set(false);
        this.form.reset();
        this.toast.success('Cierre programado');
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }

  async remove(b: Blackout): Promise<void> {
    const ok = await this.confirm.ask({ title: '¿Eliminar el cierre?', message: 'La zona vuelve a quedar disponible en ese horario.', confirmLabel: 'Eliminar', tone: 'danger' });
    if (!ok) return;
    this.api.delete(`/common-areas/${this.row().id}/blackouts/${b.id}`).subscribe({
      next: () => {
        this.toast.success('Cierre eliminado');
        this.load();
      },
    });
  }
}
