import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { CONTRACT_TYPES, HISTORY_EVENT_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { formatMoney, formatNumber } from '../../../../shared/format/format';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { BASE } from '../../hr.constants';

interface Profile {
  activeContract: { id: string; contractType: string; startDate: string; endDate: string | null; baseSalary?: string; trialPeriodEnd: string | null } | null;
  vacations: { totalAvailable: number; totalTaken: number; periods: { periodStart: string; periodEnd: string; accrued: number; taken: number; compensated: number; available: number }[] } | null;
  history?: { id: string; eventType: string; eventDate: string; description: string }[];
}

/** Seguridad social que debe tener todo empleado directo (la alerta del resumen usa los mismos campos). */
export const SOCIAL_SECURITY: { key: string; label: string }[] = [
  { key: 'epsName', label: 'EPS' },
  { key: 'pensionFund', label: 'Pensión' },
  { key: 'arlName', label: 'ARL' },
  { key: 'compensationFund', label: 'Caja de compensación' },
  { key: 'severanceFund', label: 'Cesantías' },
];

/** Afiliaciones faltantes de un empleado directo (los tercerizados las tiene su empresa). */
export function missingAffiliations(e: Record<string, any>): string[] {
  if (e['employmentOrigin'] !== 'direct') return [];
  return SOCIAL_SECURITY.filter((s) => s.key !== 'severanceFund' && !e[s.key]).map((s) => s.label);
}

/** Panel del detalle del empleado (RR. HH. y nómina): contrato vigente, seguridad social, vacaciones e historial. */
@Component({
  selector: 'app-employee-profile-panel',
  standalone: true,
  imports: [RouterLink, DateTimePipe],
  template: `
    <section class="card">
      <header class="card-header head"><h2>Contrato y seguridad social</h2></header>
      <div class="card-body">
        @if (profile(); as p) {
          @if (p.activeContract; as c) {
            <dl class="figures">
              <div><dt>Contrato vigente</dt><dd><a [routerLink]="[base, 'contratos', c.id]">{{ contractTypes[c.contractType] ?? c.contractType }}</a></dd></div>
              <div><dt>Desde</dt><dd>{{ c.startDate | dateTime: 'date' }}</dd></div>
              <div><dt>Hasta</dt><dd>{{ c.endDate ? (c.endDate | dateTime: 'date') : 'Indefinido' }}</dd></div>
              @if (c.baseSalary != null) { <div><dt>Salario</dt><dd>{{ money(c.baseSalary) }}</dd></div> }
            </dl>
            @if (c.trialPeriodEnd) { <p class="muted">Periodo de prueba hasta {{ c.trialPeriodEnd | dateTime: 'date' }}.</p> }
          } @else if (row().employmentStatus !== 'terminated') {
            <p class="muted"><span class="chip-warn">Sin contrato vigente</span> Usa "Nuevo contrato" para registrarlo.</p>
          }
        }

        <h3>Afiliaciones</h3>
        <ul class="items">
          @for (s of affiliations; track s.key) {
            <li>
              <span>{{ s.label }}</span>
              @if (row()[s.key]) { <strong>{{ row()[s.key] }}</strong> }
              @else if (row().employmentOrigin === 'direct' && s.key !== 'severanceFund') { <span class="chip-warn">Falta</span> }
              @else { <span class="muted">—</span> }
            </li>
          }
        </ul>
      </div>
    </section>

    @if (profile()?.vacations; as v) {
      <section class="card">
        <header class="card-header head">
          <h2>Vacaciones</h2>
          <span class="muted">{{ num(v.totalAvailable) }} días disponibles · {{ num(v.totalTaken) }} tomados</span>
        </header>
        <div class="table-container">
          <table class="table">
            <thead><tr><th>Periodo</th><th class="end">Causados</th><th class="end">Tomados</th><th class="end">Compensados</th><th class="end">Disponibles</th></tr></thead>
            <tbody>
              @for (p of v.periods; track p.periodStart) {
                <tr>
                  <td class="nowrap">{{ p.periodStart | dateTime: 'date' }} – {{ p.periodEnd | dateTime: 'date' }}</td>
                  <td class="end">{{ num(p.accrued) }}</td>
                  <td class="end">{{ num(p.taken) }}</td>
                  <td class="end">{{ num(p.compensated) }}</td>
                  <td class="end"><strong>{{ num(p.available) }}</strong></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }

    @if (profile()?.history?.length) {
      <section class="card">
        <header class="card-header"><h2>Historial laboral</h2></header>
        <div class="card-body">
          <ul class="items">
            @for (h of profile()!.history; track h.id) {
              <li>
                <span><strong>{{ events[h.eventType] ?? h.eventType }}</strong> · {{ h.description }}</span>
                <small class="muted nowrap">{{ h.eventDate | dateTime: 'date' }}</small>
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styleUrl: '../hr-panels.scss',
})
export class EmployeeProfilePanelComponent {
  private readonly api = inject(ApiService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly profile = signal<Profile | null>(null);
  readonly base = BASE;
  readonly affiliations = SOCIAL_SECURITY;
  readonly contractTypes: Partial<Record<string, string>> = CONTRACT_TYPES;
  readonly events: Partial<Record<string, string>> = HISTORY_EVENT_TYPES;

  constructor() {
    effect(() => {
      const r = this.row();
      untracked(() => this.load(r.id));
    });
  }

  private load(id: string): void {
    // 403 para quien no es RR. HH. ni nómina: el panel muestra solo las afiliaciones.
    this.api.get<Profile>(`/employees/${id}/profile`, undefined, { silent: true }).subscribe({ next: (p) => this.profile.set(p), error: () => this.profile.set(null) });
  }

  money(v: unknown): string {
    return formatMoney(v);
  }

  num(v: unknown): string {
    return formatNumber(v, 2);
  }
}
