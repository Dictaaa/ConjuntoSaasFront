import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Campana de notificaciones. El contador se conectará a GET /notifications en la fase de Comunicaciones. */
@Component({
  selector: 'app-notification-menu',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './notification-menu.component.html',
  styleUrl: './notification-menu.component.scss',
})
export class NotificationMenuComponent {
  readonly link = input('/admin/notificaciones');
  readonly unread = input(0);
}
