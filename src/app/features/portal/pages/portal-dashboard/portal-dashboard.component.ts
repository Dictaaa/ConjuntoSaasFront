import { Component } from '@angular/core';
import { DashboardViewComponent } from '../../../dashboard/components/dashboard-view/dashboard-view.component';
import { PORTAL_SHORTCUTS, PORTAL_WIDGETS, portalIntro } from '../../portal-dashboard.config';

/** /portal — inicio del residente o propietario: bloques de portal-dashboard.config.ts con GET /dashboard/portal. */
@Component({
  selector: 'app-portal-dashboard',
  standalone: true,
  imports: [DashboardViewComponent],
  template: `<app-dashboard-view endpoint="/dashboard/portal" [widgets]="widgets" [shortcuts]="shortcuts" [intro]="intro" />`,
})
export class PortalDashboardComponent {
  readonly widgets = PORTAL_WIDGETS;
  readonly shortcuts = PORTAL_SHORTCUTS;
  readonly intro = portalIntro;
}
