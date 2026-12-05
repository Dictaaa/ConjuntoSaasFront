import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ApiService } from '../../../../core/http/api.service';
import { RESIDENT_TYPES, UNIT_KINDS } from '../../../../shared/catalogs/labels';
import { formatNumber } from '../../../../shared/format/format';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

/** Vivienda del usuario (GET /me/units): una por inmueble donde es propietario u ocupante. */
export interface MyUnit {
  id: string;
  code: string;
  number: string | null;
  kind: string | null;
  coefficient: string | null;
  building: { id: string; code: string; name: string } | null;
  isOwner: boolean;
  residentType: string | null;
  canAuthorizeVisits: boolean;
  canMakeReservations: boolean;
  canReceivePackages: boolean;
}

/** "Propietario y residente", "Arrendatario"… */
export function relationLabel(u: Pick<MyUnit, 'isOwner' | 'residentType'>): string {
  const occ = u.residentType ? (RESIDENT_TYPES[u.residentType] ?? u.residentType) : null;
  if (u.isOwner) return occ && u.residentType !== 'owner' ? `Propietario · ${occ}` : u.residentType ? 'Propietario y residente' : 'Propietario';
  return occ ?? 'Residente';
}

/** Lo que el usuario puede hacer en la vivienda. */
export function unitRights(u: MyUnit): string[] {
  return [u.canAuthorizeVisits && 'Autorizar visitas', u.canMakeReservations && 'Reservar zonas comunes', u.canReceivePackages && 'Recibir correspondencia']
    .filter((x): x is string => !!x);
}

@Component({
  selector: 'app-my-property',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Mi vivienda" subtitle="Inmuebles donde eres propietario o residente" />
    @if (units() === null) {
      <app-loading />
    } @else if (!units()!.length) {
      <div class="card">
        <app-empty-state icon="home" title="Sin viviendas asociadas" message="Pide a la administración que te registre como propietario o residente de tu inmueble." />
      </div>
    } @else {
      <div class="grid">
        @for (u of units(); track u.id) {
          <section class="card">
            <header class="card-header head">
              <h2>{{ u.code }}</h2>
              <span class="tag">{{ relation(u) }}</span>
            </header>
            <div class="card-body">
              <dl class="facts">
                @if (u.building) { <div><dt>Torre</dt><dd>{{ u.building.name || u.building.code }}</dd></div> }
                @if (u.kind) { <div><dt>Tipo</dt><dd>{{ kinds[u.kind] ?? u.kind }}</dd></div> }
                @if (u.coefficient) { <div><dt>Coeficiente</dt><dd>{{ pct(u.coefficient) }} %</dd></div> }
              </dl>
              @if (rights(u).length) { <p class="muted">Puedes: {{ rights(u).join(' · ') }}.</p> }
              <div class="links">
                @if (can('invoices.view')) { <a class="btn btn-outline btn-sm" routerLink="/portal/pagos" [queryParams]="{ unitId: u.id }">Estado de cuenta</a> }
                @if (u.canAuthorizeVisits && can('visitors.create')) { <a class="btn btn-outline btn-sm" routerLink="/portal/visitantes/nuevo">Autorizar visita</a> }
                @if (u.canMakeReservations && can('reservations.create')) { <a class="btn btn-outline btn-sm" routerLink="/portal/reservas/nuevo">Reservar</a> }
              </div>
            </div>
          </section>
        }
      </div>
    }
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: var(--space-4); }
    .head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); h2 { margin: 0; } }
    .tag { font-size: 0.8rem; padding: 0 var(--space-2); border-radius: 999px; background: var(--c-sand); }
    .facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(110px, 100%), 1fr)); gap: var(--space-2); margin: 0 0 var(--space-3);
      dt { font-size: 0.8rem; color: var(--c-muted); } dd { margin: 0; } }
    .muted { color: var(--c-muted); }
    .links { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  `,
})
export class MyPropertyComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);

  readonly units = signal<MyUnit[] | null>(null);
  readonly kinds: Partial<Record<string, string>> = UNIT_KINDS;
  relation = relationLabel;
  rights = unitRights;

  ngOnInit(): void {
    this.api.list<MyUnit>('/me/units').subscribe({ next: (p) => this.units.set(p.data), error: () => this.units.set([]) });
  }

  can(p: string): boolean {
    return this.perms.can(p);
  }

  pct(v: unknown): string {
    return formatNumber(v, 4);
  }
}
