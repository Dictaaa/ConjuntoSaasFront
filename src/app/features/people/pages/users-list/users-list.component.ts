import { Component } from '@angular/core';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { PEOPLE_TABS } from '../../people.resources';

/**
 * Usuarios con acceso al conjunto. El backend aún no expone /users ni /memberships
 * (Fase 4): cuando exista, este listado pasa a ser un ResourceConfig más.
 */
@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [PageHeaderComponent, ResourceTabsComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Usuarios" subtitle="Personas con acceso a la plataforma en este conjunto" />
    <app-resource-tabs [tabs]="tabs" />
    <div class="card">
      <app-empty-state icon="manage_accounts" title="Disponible próximamente"
        message="La gestión de usuarios e invitaciones necesita los endpoints de usuarios y membresías en el backend." />
    </div>
  `,
})
export class UsersListComponent {
  readonly tabs = PEOPLE_TABS;
}
