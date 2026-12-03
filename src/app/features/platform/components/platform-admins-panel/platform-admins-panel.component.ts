import { Component, computed, inject, input } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { ConfirmService } from '../../../../shared/ui/confirm-dialog/confirm.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

export interface PlatformAdmin {
  id: string;
  status: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  userStatus: string;
  roleName: string;
}

/** Estado que se muestra: la cuenta sin activar pesa más que la membresía. */
export const adminStatus = (a: Pick<PlatformAdmin, 'status' | 'userStatus'>) => (a.userStatus === 'pending' ? 'pending' : a.status);

/**
 * Administradores de una empresa o de un conjunto (row.admins, que trae el detalle). Se invitan con la acción
 * "Invitar administrador" del recurso; aquí se les quita el acceso.
 */
@Component({
  selector: 'app-platform-admins-panel',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    <section class="card">
      <header class="card-header head"><h2>Administradores</h2></header>
      <div class="card-body">
        @if (admins().length) {
          <ul class="rows">
            @for (a of admins(); track a.id) {
              <li>
                <span class="grow">{{ name(a) }}<small>{{ a.email }} · {{ a.roleName }}</small></span>
                <app-status-badge [status]="status(a)" domain="member" />
                <button type="button" class="btn btn-ghost btn-icon danger" [attr.aria-label]="'Quitar acceso a ' + a.email" (click)="revoke(a)">
                  <span class="material-symbols-outlined" aria-hidden="true">person_remove</span>
                </button>
              </li>
            }
          </ul>
        } @else {
          <p class="muted">Aún no tiene administradores. Usa «Invitar administrador» para darle acceso a alguien.</p>
        }
      </div>
    </section>
  `,
  styleUrl: '../platform-panels.scss',
})
export class PlatformAdminsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly admins = computed<PlatformAdmin[]>(() => this.row().admins ?? []);
  readonly status = adminStatus;
  name = (a: PlatformAdmin) => [a.firstName, a.lastName].filter(Boolean).join(' ');

  async revoke(a: PlatformAdmin): Promise<void> {
    const ok = await this.confirm.ask({ title: `¿Quitar el acceso a ${this.name(a)}?`, message: 'Deja de administrar aquí. Su cuenta y sus demás accesos se mantienen.', confirmLabel: 'Quitar acceso', tone: 'danger' });
    if (!ok) return;
    this.api.delete(`${this.resource().endpoint}/${this.row().id}/admins/${a.id}`).subscribe({
      next: () => {
        this.toast.success('Acceso retirado');
        this.reload()();
      },
    });
  }
}
