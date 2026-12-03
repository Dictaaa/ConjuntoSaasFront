import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PermissionsService } from '../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../core/context/plan-features.service';
import { ResourceTab } from '../resource.models';

/** Pestañas entre recursos de un mismo módulo (ej. Inmuebles · Torres y bloques). Solo muestra las permitidas. */
@Component({
  selector: 'app-resource-tabs',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (visible().length > 1) {
      <nav class="tabs" aria-label="Secciones">
        @for (t of visible(); track t.link) {
          <a [routerLink]="t.link" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: !!t.exact }" #rla="routerLinkActive"
             [attr.aria-current]="rla.isActive ? 'page' : null">{{ t.label }}</a>
        }
      </nav>
    }
  `,
  styles: `
    .tabs { display: flex; gap: var(--space-1); margin-bottom: var(--space-5); border-bottom: 1px solid var(--c-line); overflow-x: auto; }
    a { padding: 0.6rem 0.9rem; border-bottom: 2px solid transparent; color: var(--c-muted); font-size: var(--text-sm); font-weight: 600; white-space: nowrap; }
    a:hover { color: var(--c-ink); }
    a.active { border-bottom-color: var(--c-primary-dark); color: var(--c-ink); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceTabsComponent {
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  readonly tabs = input<ResourceTab[]>([]);
  readonly visible = computed(() => this.tabs().filter((t) => this.perms.can(t.permission) && (!t.feature || this.plan.enabled(t.feature))));
}
