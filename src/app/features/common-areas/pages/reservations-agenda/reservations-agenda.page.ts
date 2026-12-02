import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { toLocalInput } from '../../../../shared/crud/dynamic-form';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { COMMON_AREAS_TABS, RESERVATIONS_RESOURCE } from '../../common-areas.resources';

interface AgendaReservation {
  id: string;
  reservationNumber: string;
  startsAt: string;
  endsAt: string;
  attendeesCount: number;
  purpose: string | null;
  status: string;
  commonArea?: { id: string; name: string } | null;
  unit?: { code: string } | null;
}

/** Reservas de un día agrupadas por zona (sin las rechazadas ni canceladas). */
export function groupByArea(rows: AgendaReservation[]): { area: string; items: AgendaReservation[] }[] {
  const groups = new Map<string, AgendaReservation[]>();
  for (const r of rows) {
    if (r.status === 'rejected' || r.status === 'cancelled') continue;
    const key = r.commonArea?.name ?? 'Sin zona';
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([area, items]) => ({ area, items: items.sort((x, y) => x.startsAt.localeCompare(y.startsAt)) }));
}

/** /admin/zonas-comunes/agenda */
@Component({
  selector: 'app-reservations-agenda',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ResourceTabsComponent, StatusBadgeComponent, EmptyStateComponent, LoadingComponent, DateTimePipe],
  templateUrl: './reservations-agenda.page.html',
  styleUrl: './reservations-agenda.page.scss',
})
export class ReservationsAgendaPage {
  private readonly api = inject(ApiService);

  readonly tabs = COMMON_AREAS_TABS;
  readonly base = RESERVATIONS_RESOURCE.basePath;
  readonly date = signal(toLocalInput(new Date()).slice(0, 10));
  readonly rows = signal<AgendaReservation[] | null>(null);
  readonly error = signal(false);
  readonly groups = computed(() => groupByArea(this.rows() ?? []));

  constructor() {
    effect(() => {
      const d = this.date();
      untracked(() => this.load(d));
    });
  }

  load(date = this.date()): void {
    this.rows.set(null);
    this.error.set(false);
    this.api.list<AgendaReservation>('/reservations', { from: date, to: date, page: 1, limit: 100, sort: 'startsAt:asc' }).subscribe({
      next: (p) => this.rows.set(p.data),
      error: () => this.error.set(true),
    });
  }

  shift(days: number): void {
    const d = new Date(`${this.date()}T12:00:00`);
    d.setDate(d.getDate() + days);
    this.date.set(toLocalInput(d).slice(0, 10));
  }
}
