import { Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { NavItem } from '../../../navigation';
import { NotificationMenuComponent } from '../../../admin-shell/components/notification-menu/notification-menu.component';
import { UserMenuComponent } from '../../../admin-shell/components/user-menu/user-menu.component';
import { TourButtonComponent } from '../../../../shared/ui/tour-button/tour-button.component';

@Component({
  selector: 'app-portal-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NotificationMenuComponent, UserMenuComponent, TourButtonComponent],
  templateUrl: './portal-header.component.html',
  styleUrl: './portal-header.component.scss',
})
export class PortalHeaderComponent {
  readonly ctx = inject(ComplexContextService);
  /** Ítems ya filtrados por permisos. */
  readonly items = input.required<NavItem[]>();
}
