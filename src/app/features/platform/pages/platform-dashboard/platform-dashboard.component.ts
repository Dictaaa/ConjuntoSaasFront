import { Component } from '@angular/core';
import { DashboardViewComponent } from '../../../dashboard/components/dashboard-view/dashboard-view.component';
import { PLATFORM_SHORTCUTS, PLATFORM_WIDGETS } from '../../platform-dashboard.config';

/** /platform — resumen de la plataforma (GET /platform/dashboard). */
@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  imports: [DashboardViewComponent],
  template: `<app-dashboard-view endpoint="/platform/dashboard" subtitle="Consola de la plataforma" [widgets]="widgets" [shortcuts]="shortcuts" />`,
})
export class PlatformDashboardComponent {
  readonly widgets = PLATFORM_WIDGETS;
  readonly shortcuts = PLATFORM_SHORTCUTS;
}
