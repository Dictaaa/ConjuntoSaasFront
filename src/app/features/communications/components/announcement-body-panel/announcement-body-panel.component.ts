import { Component, effect, inject, input, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { NotificationService } from '../../../../core/notifications/notification.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';

/**
 * Panel del detalle del comunicado: el mensaje completo. Si quien lo abre es un destinatario
 * (el backend le envía `myStatus`) y no lo había leído, lo marca como leído.
 */
@Component({
  selector: 'app-announcement-body-panel',
  standalone: true,
  template: `
    <section class="card">
      <header class="card-header"><h2>Mensaje</h2></header>
      <div class="card-body body">{{ row().body }}</div>
    </section>
  `,
  styles: `
    h2 { margin: 0; font-family: var(--font-sans); font-size: var(--text-base); letter-spacing: 0; }
    .body { white-space: pre-line; overflow-wrap: anywhere; line-height: 1.6; }
  `,
})
export class AnnouncementBodyPanelComponent {
  private readonly api = inject(ApiService);
  private readonly inbox = inject(NotificationService);
  private marked: string | null = null;

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  constructor() {
    effect(() => {
      const r = this.row();
      if (!r?.myStatus || r.myStatus.readAt || this.marked === r.id) return;
      this.marked = r.id;
      untracked(() =>
        // Marca también leída la notificación del comunicado: se actualiza la campana.
        this.api.post(`/announcements/${r.id}/read`).subscribe({ next: () => this.inbox.refreshCount(), error: () => undefined }),
      );
    });
  }
}
