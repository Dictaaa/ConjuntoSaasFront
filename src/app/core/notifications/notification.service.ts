import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../http/api.service';
import { Page } from '../../shared/models/page';

/** Notificación de la bandeja del usuario (GET /notifications/me, solo canal in_app). */
export interface InboxNotification {
  id: string;
  notificationType: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  entityType: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
}

export type InboxArea = 'admin' | 'portal';

/**
 * A dónde lleva cada notificación según el registro que la originó y el área del usuario.
 * Un tipo sin ruta (módulo aún sin pantalla) se muestra sin enlace. Agregar un módulo = agregar una línea.
 */
const ENTITY_LINKS: Record<InboxArea, Record<string, (id: string) => string>> = {
  admin: {
    announcements: (id) => `/admin/comunicados/${id}`,
    pqrs_requests: (id) => `/admin/pqrs/${id}`,
    invoices: (id) => `/admin/finanzas/facturas/${id}`,
    expenses: (id) => `/admin/finanzas/gastos/${id}`,
    documents: (id) => `/admin/documentos/${id}`,
    reservations: (id) => `/admin/zonas-comunes/reservas/${id}`,
    visits: (id) => `/admin/porteria/visitas/${id}`,
    work_orders: (id) => `/admin/mantenimiento/ordenes/${id}`,
    assemblies: (id) => `/admin/asambleas/${id}`,
    assembly_decisions: (id) => `/admin/asambleas/compromisos/${id}`,
    votings: (id) => `/admin/asambleas/votaciones/${id}`,
    leave_requests: (id) => `/admin/rrhh/permisos/${id}`,
    employee_tasks: (id) => `/admin/rrhh/tareas/${id}`,
  },
  portal: {
    announcements: (id) => `/portal/comunicados/${id}`,
    pqrs_requests: (id) => `/portal/pqrs/${id}`,
    invoices: () => '/portal/pagos',
    reservations: () => '/portal/reservas',
    visits: () => '/portal/visitantes',
    assemblies: (id) => `/portal/asambleas/${id}`,
    votings: (id) => `/portal/asambleas/votaciones/${id}`,
    documents: (id) => `/portal/documentos/${id}`,
  },
};

export function notificationLink(n: Pick<InboxNotification, 'entityType' | 'entityId'>, area: InboxArea): string | null {
  const to = n.entityType ? ENTITY_LINKS[area][n.entityType] : undefined;
  return to && n.entityId ? to(n.entityId) : null;
}

/** Bandeja de notificaciones del usuario en el conjunto activo y su contador de no leídas (la campana). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = inject(ApiService);

  /** No leídas (para la campana). */
  readonly unread = signal(0);

  /** Actualiza el contador. En segundo plano: si falla, no muestra avisos. */
  refreshCount(): void {
    this.api.get<{ unread: number }>('/notifications/me/unread-count', undefined, { silent: true }).subscribe({
      next: (r) => this.unread.set(r?.unread ?? 0),
      error: () => undefined,
    });
  }

  list(query: { page: number; limit: number; unread?: boolean; type?: string | null }): Observable<Page<InboxNotification>> {
    return this.api.list<InboxNotification>('/notifications/me', { page: query.page, limit: query.limit, unread: query.unread || null, type: query.type || null });
  }

  markRead(id: string): Observable<InboxNotification> {
    return this.api.post<InboxNotification>(`/notifications/${id}/read`).pipe(tap(() => this.unread.update((n) => Math.max(0, n - 1))));
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.api.post<{ updated: number }>('/notifications/me/read-all').pipe(tap(() => this.unread.set(0)));
  }
}
