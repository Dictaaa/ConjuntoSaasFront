import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { ASSEMBLY_MODALITIES, ASSEMBLY_TYPES, ATTENDANCE_TYPES, DECISION_STATUSES, VOTING_RESULTS, VOTING_TYPES } from '../../../../shared/catalogs/labels';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { VotingResults } from '../../components/voting-results-panel/voting-results-panel.component';

export interface AssemblyMinutes {
  assembly: {
    number: string; type: string; title: string; modality: string; location: string | null;
    firstCallAt: string | null; secondCallAt: string | null; convenedAt: string | null; startedAt: string | null; endedAt: string | null;
    status: string; totalUnits: number | null; totalCoefficient: string | null;
  };
  president: string | null;
  secretary: string | null;
  quorum: { reachedAt: string | null; finalPct: string | null; timeline: { takenAt: string; presentCoefficient: string }[] };
  agenda: { id: string; itemOrder: number; title: string; description: string | null }[];
  attendance: { unit: string; attendee: string; type: string; coefficient: string; hasVotingRight: boolean; reason: string | null; isVirtual: boolean; checkedInAt: string; checkedOutAt: string | null }[];
  proxies: { unit: string; grantor: string; proxy: string; status: string }[];
  votings: (VotingResults & { voting: { id: string; title: string; type: string; isSecret: boolean; status: string; legalBasis: string | null } })[];
  decisions: { id: string; decisionNumber: string; title: string; description: string | null; status: string; dueDate: string | null }[];
}

/** Suma de coeficientes presentes con voto, para el resumen de asistencia. */
export function presentWithVote(m: Pick<AssemblyMinutes, 'attendance'>): number {
  return Math.round(m.attendance.filter((a) => a.hasVotingRight).reduce((s, a) => s + Number(a.coefficient || 0), 0) * 1e4) / 1e4;
}

/**
 * Acta de la asamblea: lo que dejó el sistema (convocatoria, quórum, asistencia, poderes, votaciones y compromisos),
 * lista para imprimir o guardar en PDF desde el navegador. La administración la ve en cualquier momento (borrador);
 * los propietarios, cuando la asamblea terminó.
 */
@Component({
  selector: 'app-assembly-minutes-page',
  standalone: true,
  imports: [DateTimePipe, EmptyStateComponent, LoadingComponent, PageHeaderComponent],
  templateUrl: './assembly-minutes.page.html',
  styleUrl: './assembly-minutes.page.scss',
})
export class AssemblyMinutesPage {
  private readonly api = inject(ApiService);

  /** :id de la ruta (withComponentInputBinding) */
  readonly id = input.required<string>();

  readonly data = signal<AssemblyMinutes | null>(null);
  readonly names = signal<{ president: string | null; secretary: string | null }>({ president: null, secretary: null });
  readonly error = signal<string | null>(null);
  /** La ruta es ':id/acta' (un solo nivel): '..' vuelve a la lista, así que se agrega el id. */
  readonly backLink = computed(() => ['..', this.id()]);
  readonly draft = computed(() => this.data()?.assembly.status !== 'completed');
  readonly withVote = computed(() => (this.data() ? presentWithVote(this.data()!) : 0));

  readonly types: Partial<Record<string, string>> = ASSEMBLY_TYPES;
  readonly modalities: Partial<Record<string, string>> = ASSEMBLY_MODALITIES;
  readonly attendanceTypes: Partial<Record<string, string>> = ATTENDANCE_TYPES;
  readonly votingTypes: Partial<Record<string, string>> = VOTING_TYPES;
  readonly results: Partial<Record<string, string>> = VOTING_RESULTS;
  readonly decisionStatuses: Partial<Record<string, string>> = DECISION_STATUSES;

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  load(id = this.id()): void {
    this.error.set(null);
    this.data.set(null);
    this.api.get<AssemblyMinutes>(`/assemblies/${id}/minutes`).subscribe({
      next: (m) => this.data.set(m),
      error: (e) => this.error.set(isApiError(e) && e.status < 500 ? e.message : 'No se pudo cargar el acta'),
    });
    // El acta trae solo los ids de presidente y secretario: los nombres salen del detalle.
    this.api.get<any>(`/assemblies/${id}`).subscribe({
      next: (a) => this.names.set({ president: a?.presidentPerson?.fullName ?? null, secretary: a?.secretaryPerson?.fullName ?? null }),
      error: () => undefined,
    });
  }

  print(): void {
    window.print();
  }
}
