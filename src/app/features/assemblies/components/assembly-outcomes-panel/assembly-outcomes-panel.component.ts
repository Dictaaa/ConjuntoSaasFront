import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { VOTING_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

interface VotingRow { id: string; title: string; votingType: string; status: string; result: string; isSecret: boolean }
interface DecisionRow { id: string; decisionNumber: string; title: string; status: string; dueDate: string | null; responsiblePerson?: { fullName: string } | null }

/** Panel del detalle: votaciones de la asamblea (con su resultado) y compromisos que dejó. */
@Component({
  selector: 'app-assembly-outcomes-panel',
  standalone: true,
  imports: [RouterLink, DateTimePipe, StatusBadgeComponent],
  template: `
    @if (votings()?.length || decisions()?.length || canCreateVoting()) {
      <section class="card">
        <header class="card-header"><h2>Votaciones</h2></header>
        <div class="card-body">
          @if (!votings()?.length) {
            <p class="muted">Sin votaciones. Usa "Nueva votación" para preparar las de los puntos que se votan.</p>
          } @else {
            <ul class="items">
              @for (v of votings(); track v.id) {
                <li>
                  <span>
                    <a [routerLink]="[resource().basePath, 'votaciones', v.id]"><strong>{{ v.title }}</strong></a>
                    <small class="muted"> · {{ shortType(v.votingType) }}{{ v.isSecret ? ' · secreta' : '' }}</small>
                  </span>
                  <span class="item-end">
                    @if (v.status === 'closed') { <app-status-badge [status]="v.result" domain="vresult" /> }
                    @else { <app-status-badge [status]="v.status" domain="voting" /> }
                  </span>
                </li>
              }
            </ul>
          }

          @if (decisions()?.length) {
            <h3>Compromisos</h3>
            <ul class="items">
              @for (d of decisions(); track d.id) {
                <li>
                  <span>
                    @if (staffArea()) { <a [routerLink]="[resource().basePath, 'compromisos', d.id]"><strong>{{ d.decisionNumber }}</strong></a> }
                    @else { <strong>{{ d.decisionNumber }}</strong> }
                    · {{ d.title }}
                    @if (d.responsiblePerson) { <small class="muted"> · {{ d.responsiblePerson.fullName }}</small> }
                    @if (d.dueDate) { <small class="muted"> · {{ d.dueDate | dateTime: 'date' }}</small> }
                  </span>
                  <app-status-badge [status]="d.status" domain="decision" />
                </li>
              }
            </ul>
          }
        </div>
      </section>
    }
  `,
  styleUrl: '../assembly-panels.scss',
})
export class AssemblyOutcomesPanelComponent {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly votings = signal<VotingRow[] | null>(null);
  readonly decisions = signal<DecisionRow[] | null>(null);
  readonly canCreateVoting = computed(() => this.perms.can('votings.create') && this.row().status !== 'cancelled');
  /** Los compromisos tienen pantalla propia solo en la administración (el recurso de la asamblea trae pestañas). */
  readonly staffArea = computed(() => (this.resource().tabs ?? []).length > 0);

  constructor() {
    effect(() => {
      const r = this.row();
      untracked(() => this.load(r.id));
    });
  }

  load(id: string): void {
    this.api.get<VotingRow[]>(`/assemblies/${id}/votings`).subscribe({ next: (v) => this.votings.set(v ?? []), error: () => this.votings.set([]) });
    this.api.get<DecisionRow[]>(`/assemblies/${id}/decisions`).subscribe({ next: (d) => this.decisions.set(d ?? []), error: () => this.decisions.set([]) });
  }

  shortType(t: string): string {
    return (VOTING_TYPES[t] ?? t).split(' (')[0];
  }
}
