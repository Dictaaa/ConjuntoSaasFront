import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';

export interface Quorum {
  call: 'first' | 'second';
  rule: string;
  presentUnits: number;
  presentCoefficient: string;
  presentPct: number;
  requiredPct: number | null;
  met: boolean;
  votingUnits: number;
  withoutVote: number;
  totalUnits?: number;
  quorumReachedAt?: string | null;
}

/** Cada cuánto se actualiza el quórum mientras la asamblea está en curso. */
const POLL_MS = 20_000;

/** Panel del detalle (administración): quórum vigente, con actualización automática durante la asamblea. */
@Component({
  selector: 'app-assembly-quorum-panel',
  standalone: true,
  imports: [DateTimePipe],
  template: `
    @if (q(); as q) {
      <section class="card">
        <header class="card-header head">
          <h2>Quórum</h2>
          <span [class]="q.met ? 'chip-ok' : 'chip-warn'">{{ q.met ? 'Hay quórum' : 'Sin quórum' }}</span>
        </header>
        <div class="card-body">
          <dl class="figures">
            <div><dt>Coeficiente presente</dt><dd>{{ q.presentPct }} %</dd></div>
            <div><dt>Inmuebles presentes</dt><dd>{{ q.presentUnits }}{{ total() ? ' de ' + total() : '' }}</dd></div>
            <div><dt>Con voto</dt><dd>{{ q.votingUnits }}</dd></div>
            <div [class.danger]="q.withoutVote > 0"><dt>Sin voto (mora)</dt><dd>{{ q.withoutVote }}</dd></div>
          </dl>
          @if (q.requiredPct !== null) {
            <div class="meter" role="img" [attr.aria-label]="q.presentPct + ' % presente de ' + q.requiredPct + ' % requerido'">
              <span class="fill" [class.ok]="q.met" [style.width.%]="min(q.presentPct, 100)"></span>
              <span class="mark" [style.left.%]="q.requiredPct"></span>
            </div>
            <div class="meter-legend"><span>0 %</span><span>Requerido: {{ q.requiredPct }} %</span><span>100 %</span></div>
          }
          <p class="muted">
            {{ q.call === 'second' ? 'Segunda convocatoria' : 'Primera convocatoria' }}: {{ q.rule }}.
            @if (row().quorumReachedAt) { Quórum alcanzado: {{ row().quorumReachedAt | dateTime }}. }
            @if (live()) { Se actualiza solo. }
          </p>
        </div>
      </section>
    }
  `,
  styleUrl: '../assembly-panels.scss',
})
export class AssemblyQuorumPanelComponent {
  private readonly api = inject(ApiService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  private readonly fresh = signal<Quorum | null>(null);
  /** El del detalle, o el último consultado. */
  readonly q = computed<Quorum | null>(() => this.fresh() ?? this.row().quorum ?? null);
  readonly total = computed(() => this.row().totalUnitsSnapshot ?? null);
  readonly live = computed(() => this.row().status === 'in_progress');
  readonly min = Math.min;

  constructor() {
    effect(() => {
      this.row(); // al recargar el detalle se descarta la consulta anterior
      untracked(() => this.fresh.set(null));
    });
    const timer = setInterval(() => {
      if (this.live() && document.visibilityState === 'visible') {
        this.api.get<Quorum>(`/assemblies/${this.row().id}/quorum`, undefined, { silent: true }).subscribe({ next: (q) => this.fresh.set(q), error: () => undefined });
      }
    }, POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
