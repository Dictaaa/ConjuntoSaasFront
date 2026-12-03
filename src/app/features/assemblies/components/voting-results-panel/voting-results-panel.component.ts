import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ApiService } from '../../../../core/http/api.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

export interface VotingResults {
  status: string;
  isSecret: boolean;
  voteBasis: string;
  votingType: string;
  totals: { votes: number; castWeight: string; eligibleWeight: string; eligibleUnits: number; totalCoefficient?: string };
  options: { optionId: string; label: string; kind: string; votes: number; weight: string; pctOfCast: number; pctOfEligible: number; pctOfTotal?: number }[];
  outcome: { result: string; notes: string | null; provisional?: boolean; winnerOptionId?: string };
}

const POLL_MS = 10_000;

/** Opción ganadora o "a favor" aprobada, para resaltarla. */
export function winnerId(r: VotingResults): string | null {
  if (r.outcome.winnerOptionId) return r.outcome.winnerOptionId;
  if (r.outcome.result === 'approved') return r.options.find((o) => o.kind === 'choice')?.optionId ?? null;
  return null;
}

/**
 * Panel del detalle de la votación: resultados por opción. La administración los ve en vivo (provisionales);
 * los propietarios, al cerrarse.
 */
@Component({
  selector: 'app-voting-results-panel',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    @if (results(); as r) {
      <section class="card">
        <header class="card-header head">
          <h2>{{ r.outcome.provisional ? 'Conteo parcial' : 'Resultados' }}</h2>
          @if (!r.outcome.provisional) { <app-status-badge [status]="r.outcome.result" domain="vresult" /> }
        </header>
        <div class="card-body">
          <dl class="figures">
            <div><dt>Votos</dt><dd>{{ r.totals.votes }}</dd></div>
            @if (r.voteBasis === 'coefficient') {
              <div><dt>Coeficiente votado</dt><dd>{{ +r.totals.castWeight }} %</dd></div>
              <div><dt>Coeficiente con voto presente</dt><dd>{{ +r.totals.eligibleWeight }} %</dd></div>
            } @else {
              <div><dt>Pueden votar</dt><dd>{{ +r.totals.eligibleWeight }}</dd></div>
            }
          </dl>
          <ul class="bars">
            @for (o of r.options; track o.optionId) {
              <li [class.winner]="o.optionId === winner()">
                <span class="row">
                  <span>{{ o.label }}</span>
                  <strong>{{ o.pctOfCast }} % · {{ o.votes }} voto(s){{ r.voteBasis === 'coefficient' ? ' · ' + (+o.weight) + ' %' : '' }}</strong>
                </span>
                <span class="bar"><span [style.width.%]="o.pctOfCast"></span></span>
              </li>
            }
          </ul>
          @if (r.outcome.notes) { <p class="muted" style="margin-top: var(--space-3)">{{ r.outcome.provisional ? 'Si se cerrara ahora: ' : '' }}{{ r.outcome.notes }}</p> }
        </div>
      </section>
    } @else if (hidden()) {
      <section class="card">
        <div class="card-body"><p class="muted">Los resultados se publican al cerrar la votación.</p></div>
      </section>
    }
  `,
  styleUrl: '../assembly-panels.scss',
})
export class VotingResultsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly results = signal<VotingResults | null>(null);
  readonly staff = computed(() => this.perms.can('votings.update'));
  /** El propietario no ve resultados hasta que cierra. */
  readonly hidden = computed(() => this.row().status === 'open' && !this.staff());
  readonly winner = computed(() => (this.results() ? winnerId(this.results()!) : null));

  constructor() {
    effect(() => {
      const r = this.row();
      untracked(() => this.load(r));
    });
    const timer = setInterval(() => {
      if (this.row().status === 'open' && this.staff() && document.visibilityState === 'visible') this.load(this.row(), true);
    }, POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  private load(r: any, silent = false): void {
    const visible = r.status === 'closed' || (this.staff() && r.status === 'open');
    if (!visible) {
      this.results.set(null);
      return;
    }
    this.api.get<VotingResults>(`/votings/${r.id}/results`, undefined, { silent }).subscribe({ next: (x) => this.results.set(x), error: () => undefined });
  }
}
