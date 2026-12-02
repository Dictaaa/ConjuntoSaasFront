import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RESIDENT_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';

interface UnitRef { id: string; code: string }

/** Panel del detalle de persona: inmuebles de los que es propietaria y donde reside. */
@Component({
  selector: 'app-person-units-panel',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <section class="card">
      <header class="card-header"><h2>Inmuebles</h2></header>
      <div class="card-body">
        @if (ownerships().length || occupancies().length) {
          <ul>
            @for (o of ownerships(); track o.id) {
              <li>
                <a [routerLink]="['/admin/propiedades', o.unit.id]">{{ o.unit.code }}</a>
                <span class="chip">Propietario · {{ +o.ownershipPercentage }} %</span>
              </li>
            }
            @for (o of occupancies(); track o.id) {
              <li>
                <a [routerLink]="['/admin/propiedades', o.unit.id]">{{ o.unit.code }}</a>
                <span class="chip">{{ residentTypes[o.residentType] ?? 'Residente' }}</span>
              </li>
            }
          </ul>
        } @else {
          <app-empty-state [compact]="true" icon="home" title="Sin inmuebles asociados"
                           message="Asígnala como propietaria desde el detalle del inmueble." />
        }
      </div>
    </section>
  `,
  styles: `
    h2 { margin: 0; font-family: var(--font-sans); font-size: var(--text-base); letter-spacing: 0; }
    ul { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    a { font-weight: 600; }
    a:hover { color: var(--c-primary-dark); text-decoration: underline; }
  `,
})
export class PersonUnitsPanelComponent {
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly residentTypes: Partial<Record<string, string>> = RESIDENT_TYPES;
  readonly ownerships = computed<{ id: string; ownershipPercentage: string; unit: UnitRef }[]>(() => (this.row()?.ownerships ?? []).filter((o: any) => o.unit));
  readonly occupancies = computed<{ id: string; residentType: string; unit: UnitRef }[]>(() => (this.row()?.occupancies ?? []).filter((o: any) => o.unit));
}
