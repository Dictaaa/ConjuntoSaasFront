import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { UNIT_KINDS, WEEKDAYS } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';

export interface DayRow { day: number; open: boolean; from: string; to: string; untilMidnight: boolean }
interface Restriction { restrictionKey: string; value?: unknown; description?: string | null }

/** Filas de lunes a domingo a partir de common_area_schedules ("08:00:00" → "08:00"; "24:00" = hasta medianoche). */
export function scheduleRows(schedules: { dayOfWeek: number; openTime: string; closeTime: string }[] | null | undefined): DayRow[] {
  return [1, 2, 3, 4, 5, 6, 7].map((day) => {
    const s = (schedules ?? []).find((x) => Number(x.dayOfWeek) === day);
    const to = s?.closeTime?.slice(0, 5) ?? '22:00';
    return { day, open: !!s, from: s?.openTime?.slice(0, 5) ?? '08:00', to: to === '24:00' ? '23:59' : to, untilMidnight: to === '24:00' };
  });
}

/** Filas abiertas → cuerpo de PUT /common-areas/:id/schedules. */
export function schedulesBody(rows: DayRow[]) {
  return rows.filter((r) => r.open).map((r) => ({ dayOfWeek: r.day, openTime: r.from, closeTime: r.untilMidnight ? '24:00' : r.to }));
}

/** Panel del detalle de la zona: horario semanal y restricciones que aplica el sistema al reservar. */
@Component({
  selector: 'app-area-rules-panel',
  standalone: true,
  templateUrl: './area-rules-panel.component.html',
  styleUrl: '../area-panels.scss',
})
export class AreaRulesPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly weekdays: Partial<Record<string, string>> = WEEKDAYS;
  readonly unitKinds = Object.entries(UNIT_KINDS).map(([value, label]) => ({ value, label }));
  readonly canEdit = computed(() => !this.plan.isReadOnly() && this.perms.can('common_areas.update'));

  readonly days = signal<DayRow[]>([]);
  readonly maxAttendees = signal<string>('');
  readonly allowedKinds = signal<string[]>([]);
  readonly saving = signal<'schedule' | 'restrictions' | null>(null);
  readonly scheduleError = signal<string | null>(null);
  /** Restricciones que no maneja este panel: se conservan al guardar. */
  private others: Restriction[] = [];

  constructor() {
    effect(() => {
      const r = this.row();
      untracked(() => this.reset(r));
    });
  }

  private reset(r: any): void {
    this.days.set(scheduleRows(r.commonAreaSchedules));
    const rs: Restriction[] = r.commonAreaRestrictions ?? [];
    const max = rs.find((x) => x.restrictionKey === 'max_attendees');
    const kinds = rs.find((x) => x.restrictionKey === 'allowed_unit_kinds');
    this.maxAttendees.set(max?.value != null ? String(max.value) : '');
    this.allowedKinds.set(Array.isArray(kinds?.value) ? (kinds!.value as string[]) : []);
    this.others = rs.filter((x) => !['max_attendees', 'allowed_unit_kinds'].includes(x.restrictionKey))
      .map(({ restrictionKey, value, description }) => ({ restrictionKey, value, description }));
  }

  patchDay(i: number, patch: Partial<DayRow>): void {
    this.days.update((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  toggleKind(kind: string, on: boolean): void {
    this.allowedKinds.update((k) => (on ? [...new Set([...k, kind])] : k.filter((x) => x !== kind)));
  }

  saveSchedule(): void {
    const bad = this.days().find((d) => d.open && !d.untilMidnight && d.to <= d.from);
    if (bad) {
      this.scheduleError.set(`${WEEKDAYS[bad.day]}: el cierre debe ser posterior a la apertura`);
      return;
    }
    this.scheduleError.set(null);
    this.put('schedule', `/common-areas/${this.row().id}/schedules`, { schedules: schedulesBody(this.days()) }, 'Horario guardado');
  }

  saveRestrictions(): void {
    const restrictions: Restriction[] = [...this.others];
    const max = Number(this.maxAttendees());
    if (this.maxAttendees() !== '' && max > 0) {
      restrictions.push({ restrictionKey: 'max_attendees', value: max, description: 'Máximo de asistentes por reserva' });
    }
    if (this.allowedKinds().length) {
      restrictions.push({ restrictionKey: 'allowed_unit_kinds', value: this.allowedKinds(), description: 'Tipos de inmueble que pueden reservar' });
    }
    this.put('restrictions', `/common-areas/${this.row().id}/restrictions`, { restrictions }, 'Restricciones guardadas');
  }

  private put(kind: 'schedule' | 'restrictions', path: string, body: unknown, done: string): void {
    this.saving.set(kind);
    this.api.put(path, body).subscribe({
      next: () => {
        this.saving.set(null);
        this.toast.success(done);
        this.reload()();
      },
      error: (e) => {
        this.saving.set(null);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
