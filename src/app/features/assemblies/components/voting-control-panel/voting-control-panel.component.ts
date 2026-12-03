import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { ballotOptions } from '../../assemblies.resources';
import { Attendance } from '../assembly-attendance-panel/assembly-attendance-panel.component';

interface Participation { eligible: number; voted: number; pending: { unit: string; attendee: string }[] }
interface NominalVote { unit: string; option: string; weight: string; isProxyVote: boolean; castBy: string | null; castAt: string }

/**
 * Panel del detalle de la votación (administración): quién falta por votar, voto manual (papeleta o mano alzada
 * en asambleas presenciales) y, si no es secreta, el voto de cada inmueble.
 */
@Component({
  selector: 'app-voting-control-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe],
  template: `
    @if (row().status === 'open' || row().status === 'closed') {
      <section class="card">
        <header class="card-header head">
          <h2>Participación</h2>
          @if (part(); as p) { <span class="muted">{{ p.voted }} de {{ p.eligible }} inmuebles con voto</span> }
        </header>
        <div class="card-body">
          @if (row().status === 'open') {
            @if (part()?.pending?.length) {
              <h3 style="margin-top: 0">Faltan por votar</h3>
              <p class="muted">{{ pendingText() }}</p>
            }

            @if (writable()) {
              <h3>Registrar voto manual</h3>
              <form class="inline-form" [formGroup]="manual" (ngSubmit)="castManual()">
                <select class="form-control" formControlName="attendanceId" aria-label="Inmueble presente">
                  <option value="">Inmueble…</option>
                  @for (a of voters(); track a.id) { <option [value]="a.id">{{ a.unit?.code }} · {{ a.attendeePerson?.fullName }}</option> }
                </select>
                <select class="form-control" formControlName="optionId" aria-label="Opción">
                  <option value="">Voto…</option>
                  @for (o of options(); track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                </select>
                <button type="submit" class="btn btn-primary btn-sm" [disabled]="busy()">Registrar</button>
              </form>
            }
          }

          @if (!row().isSecret && votes()?.length) {
            <details style="margin-top: var(--space-4)">
              <summary>Voto por inmueble ({{ votes()!.length }})</summary>
              <div class="table-container">
                <table class="table">
                  <thead><tr><th>Inmueble</th><th>Voto</th><th class="end">Peso</th><th>Emitido por</th><th>Hora</th></tr></thead>
                  <tbody>
                    @for (v of votes(); track $index) {
                      <tr>
                        <td>{{ v.unit }}</td>
                        <td>{{ v.option }}</td>
                        <td class="end">{{ +v.weight }}</td>
                        <td>{{ v.castBy ?? '—' }}{{ v.isProxyVote ? ' (poder)' : '' }}</td>
                        <td class="nowrap">{{ v.castAt | dateTime: 'time' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </details>
          } @else if (row().isSecret) {
            <p class="muted" style="margin-top: var(--space-3)">Votación secreta: no se muestra el voto de cada inmueble.</p>
          }
        </div>
      </section>
    }
  `,
  styleUrl: '../assembly-panels.scss',
})
export class VotingControlPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly part = signal<Participation | null>(null);
  readonly votes = signal<NominalVote[] | null>(null);
  private readonly attendances = signal<Attendance[]>([]);
  readonly busy = signal(false);
  readonly writable = computed(() => !this.plan.isReadOnly());
  readonly options = computed(() => ballotOptions(this.row()));
  /** Presentes con voto que aún no han votado. */
  readonly voters = computed(() => {
    const pending = new Set((this.part()?.pending ?? []).map((p) => p.unit));
    return this.attendances().filter((a) => !a.checkedOutAt && a.hasVotingRight && pending.has(a.unit?.code ?? ''));
  });
  readonly pendingText = computed(() => (this.part()?.pending ?? []).map((p) => `${p.unit} (${p.attendee})`).join(', '));

  readonly manual = new FormGroup({
    attendanceId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    optionId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    effect(() => {
      const r = this.row();
      untracked(() => this.load(r));
    });
  }

  private load(r: any): void {
    if (r.status !== 'open' && r.status !== 'closed') return;
    if (r.status === 'open') {
      this.api.get<Participation>(`/votings/${r.id}/participation`).subscribe({ next: (p) => this.part.set(p), error: () => undefined });
      this.api.get<{ attendances: Attendance[] }>(`/assemblies/${r.assemblyId}/attendances`).subscribe({ next: (d) => this.attendances.set(d.attendances ?? []), error: () => undefined });
    }
    if (!r.isSecret) this.api.get<NominalVote[]>(`/votings/${r.id}/votes`).subscribe({ next: (v) => this.votes.set(v ?? []), error: () => this.votes.set([]) });
  }

  castManual(): void {
    if (this.manual.invalid || this.busy()) {
      this.manual.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.api.post<{ unit: string }>(`/votings/${this.row().id}/manual-vote`, this.manual.getRawValue()).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.manual.reset();
        this.toast.success(`Voto de ${res?.unit ?? 'el inmueble'} registrado`);
        this.reload()();
      },
      error: (e) => {
        this.busy.set(false);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
