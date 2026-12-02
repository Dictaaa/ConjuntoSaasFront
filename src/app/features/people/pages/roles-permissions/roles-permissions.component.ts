import { Component } from '@angular/core';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { PEOPLE_TABS } from '../../people.resources';

/** Roles y permisos del conjunto. Pendiente de los endpoints /roles y /permissions del backend (Fase 4). */
@Component({
  selector: 'app-roles-permissions',
  standalone: true,
  imports: [PageHeaderComponent, ResourceTabsComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Roles y permisos" subtitle="Qué puede ver y hacer cada rol" />
    <app-resource-tabs [tabs]="tabs" />
    <div class="card">
      <app-empty-state icon="admin_panel_settings" title="Disponible próximamente"
        message="La edición de roles y permisos necesita los endpoints de roles en el backend." />
    </div>
  `,
})
export class RolesPermissionsComponent {
  readonly tabs = PEOPLE_TABS;
}
