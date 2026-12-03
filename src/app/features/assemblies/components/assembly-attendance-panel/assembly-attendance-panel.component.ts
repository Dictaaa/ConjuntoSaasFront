import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ATTENDANCE_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';

export interface Attendance {
  id: string;
  unitId: string;
  attendeePersonId: string;
  attendanceType: string;
  coefficient: string;
  hasVotingRight: boolean;
  votingRestrictionReason: string | null;
  isVirtual: boolean;
  checkedInAt: string;
  checkedOutAt: string | null;
  unit?: { id: string; code: string };
  attendeePerson?: { id: string; fullName: string; documentNumber?: string };
}

interface AttendanceList {
  summary: { total: number; present: number; withVote: number; withoutVote: number; proxies: number; coefficient: string };
  attendances: Attendance[];
}

/** Panel del detalle (administración): asistentes, salida, derecho a voto. El registro va por la acción "Registrar asistencia". */
@Component({
  selector: 'app-assembly-attendance-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe, EmptyStateComponent, LoadingComponent],
  templateUrl: './assembly-attendance-panel.component.html',
  styleUrl: '../assembly-panels.scss',
})
export class AssemblyAttendancePanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly types: Partial<Record<string, string>> = ATTENDANCE_TYPES;
  readonly data = signal<AttendanceList | null>(null);
  readonly error = signal(false);
  readonly busy = signal<string | null>(null);
  /** Asistente al que se le está cambiando el derecho a voto. */
  readonly editing = signal<Attendance | null>(null);
  readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(255)] });

  readonly open = computed(() => ['convened', 'in_progress'].includes(this.row().status) && !this.plan.isReadOnly());
  readonly visible = computed(() => ['convened', 'in_progress', 'completed'].includes(this.row().status));

  constructor() {
    effect(() => {
      const r = this.row();
      if (['convened', 'in_progress', 'completed'].includes(r.status)) untracked(() => this.load());
    });
  }

  load(): void {
    this.error.set(false);
    this.api.get<AttendanceList>(`/assemblies/${this.row().id}/attendances`).subscribe({ next: (d) => this.data.set(d), error: () => this.error.set(true) });
  }

  checkOut(a: Attendance): void {
    this.post(a.id, `/check-out`, undefined, `${a.unit?.code} registró su salida`);
  }

  recheck(a: Attendance): void {
    this.post(a.id, `/recheck`, undefined, 'Derecho a voto recalculado con la cartera de hoy');
  }

  startEdit(a: Attendance): void {
    this.editing.set(a);
    this.reason.reset();
  }

  saveRight(): void {
    const a = this.editing();
    if (!a) return;
    if (this.reason.invalid) {
      this.reason.markAsTouched();
      return;
    }
    const hasVotingRight = !a.hasVotingRight;
    this.post(a.id, `/voting-right`, { hasVotingRight, reason: this.reason.value.trim() }, hasVotingRight ? 'Se le dio derecho a voto' : 'Se le retiró el derecho a voto', () =>
      this.editing.set(null),
    );
  }

  private post(attId: string, suffix: string, body: unknown, ok: string, after?: () => void): void {
    if (this.busy()) return;
    this.busy.set(attId);
    this.api.post(`/assemblies/${this.row().id}/attendances/${attId}${suffix}`, body).subscribe({
      next: () => {
        this.busy.set(null);
        after?.();
        this.toast.success(ok);
        this.reload()(); // recarga la asamblea (y el quórum); este panel se recarga con ella
      },
      error: (e) => {
        this.busy.set(null);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
