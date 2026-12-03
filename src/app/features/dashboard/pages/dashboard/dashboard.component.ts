import { Component } from '@angular/core';
import { ADMIN_SHORTCUTS, ADMIN_WIDGETS } from '../../admin-dashboard.config';
import { DashboardViewComponent } from '../../components/dashboard-view/dashboard-view.component';

/** /admin — inicio de la administración: bloques de admin-dashboard.config.ts con GET /dashboard/admin. */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DashboardViewComponent],
  template: `<app-dashboard-view endpoint="/dashboard/admin" [widgets]="widgets" [shortcuts]="shortcuts"
    emptyMessage="Tu rol no tiene indicadores en el inicio. Usa el menú para ir a tus módulos." />`,
})
export class DashboardComponent {
  readonly widgets = ADMIN_WIDGETS;
  readonly shortcuts = ADMIN_SHORTCUTS;
}
