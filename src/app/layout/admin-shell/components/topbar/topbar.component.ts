import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { NotificationMenuComponent } from '../notification-menu/notification-menu.component';
import { UserMenuComponent } from '../user-menu/user-menu.component';
import { TourButtonComponent } from '../../../../shared/ui/tour-button/tour-button.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink, NotificationMenuComponent, UserMenuComponent, TourButtonComponent],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  readonly ctx = inject(ComplexContextService);
  /** 'platform' oculta el conjunto activo y las notificaciones del conjunto. */
  readonly area = input<'admin' | 'platform'>('admin');
  readonly menuToggle = output<void>();
}
