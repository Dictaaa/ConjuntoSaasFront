import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { toLocalInput } from '../../../../shared/crud/dynamic-form';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

export interface Availability {
  date: string;
  area: { capacityMax: number | null; exclusive: boolean };
  open: { from: string; to: string } | null;
  blackouts: { startsAt: string; endsAt: string; reason: string | null }[];
  reservations: { id?: string; unit?: string; startsAt: string; endsAt: string; attendeesCount: number; status: string }[];
  freeSlots: { from: string; to: string; localFrom: string; localTo: string }[];
}

const today = () => toLocalInput(new Date()).slice(0, 10);

/** Panel del detalle de la zona: disponibilidad de un día (GET /common-areas/:id/availability). */
@Component({
  selector: 'app-area-availability-panel',
  standalone: true,
  imports: [RouterLink, DateTimePipe, StatusBadgeComponent],
  templateUrl: './area-availability-panel.component.html',
  styleUrl: '../area-panels.scss',
})
export class AreaAvailabilityPanelComponent {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly date = signal(today());
  readonly data = signal<Availability | null>(null);
  readonly error = signal(false);
  readonly reserveLink = '/admin/zonas-comunes/reservas/nuevo';
  readonly canReserve = computed(() => !this.plan.isReadOnly() && this.perms.can('reservations.create') && this.row().requiresReservation !== false);

  constructor() {
    effect(() => {
      const id = this.row().id;
      const d = this.date();
      untracked(() => this.load(id, d));
    });
  }

  load(id = this.row().id, date = this.date()): void {
    this.error.set(false);
    this.data.set(null);
    this.api.get<Availability>(`/common-areas/${id}/availability`, { date }).subscribe({
      next: (a) => this.data.set(a),
      error: () => this.error.set(true),
    });
  }

  shift(days: number): void {
    const d = new Date(`${this.date()}T12:00:00`);
    d.setDate(d.getDate() + days);
    this.date.set(toLocalInput(d).slice(0, 10));
  }

  /** Reservar en un hueco libre: abre el formulario con zona e inicio/fin prellenados. */
  slotParams(slot: Availability['freeSlots'][number]): Record<string, string> {
    return { commonAreaId: this.row().id, startsAt: toLocalInput(slot.from), endsAt: toLocalInput(slot.to) };
  }
}
