import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { PERSONS_SOURCE } from '../../../../shared/catalogs/relations';
import { RESIDENT_TYPES } from '../../../../shared/catalogs/labels';
import { RelationSelectComponent } from '../../../../shared/crud/relation-select/relation-select.component';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { FormFieldComponent } from '../../../../shared/forms/form-field/form-field.component';
import { applyServerErrors } from '../../../../shared/forms/form-errors';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';

interface PersonRef { id: string; fullName: string; documentType: string; documentNumber: string; email: string | null; mobile: string | null }
interface Ownership { id: string; ownershipPercentage: string; isPrimary: boolean; startDate: string | null; endDate: string | null; deedNumber: string | null; person: PersonRef }
interface Occupancy { id: string; residentType: string; isPrimaryContact: boolean; startDate: string | null; person: PersonRef }

/** Panel del detalle de inmueble: propietarios vigentes, residentes, traspaso e historial. */
@Component({
  selector: 'app-unit-owners-panel',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ModalComponent, FormFieldComponent, RelationSelectComponent, EmptyStateComponent, DateTimePipe],
  templateUrl: './unit-owners-panel.component.html',
  styleUrl: './unit-owners-panel.component.scss',
})
export class UnitOwnersPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly personsSource = PERSONS_SOURCE;
  readonly residentTypes: Partial<Record<string, string>> = RESIDENT_TYPES;
  readonly owners = computed<Ownership[]>(() => this.row()?.owners ?? []);
  readonly residents = computed<Occupancy[]>(() => this.row()?.residents ?? []);
  readonly ownersTotal = computed(() => this.owners().reduce((s, o) => s + Number(o.ownershipPercentage || 0), 0));
  readonly canTransfer = computed(() => !this.plan.isReadOnly() && this.perms.can('units.update'));
  readonly personLink = (p: PersonRef) => ['/admin/personas', p.id];

  // Historial
  readonly history = signal<Ownership[] | null>(null);
  readonly historyOpen = signal(false);

  // Traspaso
  readonly transferOpen = signal(false);
  readonly saving = signal(false);
  readonly transferError = signal<string | null>(null);
  readonly form = new FormGroup({
    personId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    replaceCurrent: new FormControl(true, { nonNullable: true }),
    ownershipPercentage: new FormControl(100, { nonNullable: true, validators: [Validators.required, Validators.min(0.01), Validators.max(100)] }),
    startDate: new FormControl(new Date().toISOString().slice(0, 10), { nonNullable: true }),
    deedNumber: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(60)] }),
    deedDate: new FormControl('', { nonNullable: true }),
    notary: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
  });

  openTransfer(addCoOwner = false): void {
    this.form.reset();
    this.form.patchValue({ replaceCurrent: !addCoOwner, ownershipPercentage: addCoOwner ? Math.max(0, 100 - this.ownersTotal()) || 50 : 100 });
    this.transferError.set(null);
    this.transferOpen.set(true);
  }

  submitTransfer(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const v = this.form.getRawValue();
    const body: Record<string, unknown> = { personId: v.personId, replaceCurrent: v.replaceCurrent, ownershipPercentage: Number(v.ownershipPercentage) };
    for (const k of ['startDate', 'deedNumber', 'deedDate', 'notary'] as const) if (v[k]) body[k] = v[k];
    this.saving.set(true);
    this.transferError.set(null);
    this.api.post(`/units/${this.row().id}/ownerships/transfer`, body).subscribe({
      next: () => {
        this.saving.set(false);
        this.transferOpen.set(false);
        this.history.set(null);
        this.toast.success(v.replaceCurrent ? 'Traspaso registrado' : 'Copropietario agregado');
        this.reload()();
      },
      error: (e) => {
        this.saving.set(false);
        const rest = applyServerErrors(this.form, e);
        if (rest.length || (isApiError(e) && !Array.isArray(e.details))) this.transferError.set(rest[0] ?? e.message);
      },
    });
  }

  toggleHistory(): void {
    this.historyOpen.update((o) => !o);
    if (this.historyOpen() && !this.history()) {
      this.api.get<Ownership[]>(`/units/${this.row().id}/ownerships`).subscribe({ next: (h) => this.history.set(h), error: () => this.history.set([]) });
    }
  }
}
