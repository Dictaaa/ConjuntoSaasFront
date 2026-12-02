import { Component, DestroyRef, OnInit, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../../../core/notifications/notification.service';

/** Cada cuánto se actualiza el contador (solo con la pestaña visible). */
const POLL_MS = 60_000;

/** Campana de notificaciones con el contador de no leídas (GET /notifications/me/unread-count). */
@Component({
  selector: 'app-notification-menu',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './notification-menu.component.html',
  styleUrl: './notification-menu.component.scss',
})
export class NotificationMenuComponent implements OnInit {
  private readonly inbox = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly link = input('/admin/notificaciones');
  readonly unread = this.inbox.unread;

  ngOnInit(): void {
    this.inbox.refreshCount();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.inbox.refreshCount();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && this.inbox.refreshCount();
    document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }
}
