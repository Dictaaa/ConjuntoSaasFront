import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { PQRS_STATUSES } from '../../../../shared/catalogs/labels';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';

interface Comment { id: string; body: string; isInternal: boolean; authorUserId: string | null; authorPersonId: string | null; createdAt: string }
interface Response { id: string; responseText: string; isFinal: boolean; respondedBy: string | null; sentAt: string }
interface History { from: string | null; to: string; at: string; notes: string | null }

export type ThreadEntry =
  | { kind: 'response'; id: string; at: string; text: string; final: boolean; who: string }
  | { kind: 'comment'; id: string; at: string; text: string; internal: boolean; who: string; mine: boolean }
  | { kind: 'status'; id: string; at: string; text: string };

/** Une respuestas oficiales, comentarios y cambios de estado en una sola línea de tiempo (más antiguo primero). */
export function buildThread(row: any, me: string | null): ThreadEntry[] {
  const entries: ThreadEntry[] = [
    ...((row.responses ?? []) as Response[]).map((r): ThreadEntry => ({
      kind: 'response', id: `r${r.id}`, at: r.sentAt, text: r.responseText, final: r.isFinal, who: r.respondedBy && r.respondedBy === me ? 'Tú' : 'Administración',
    })),
    ...((row.comments ?? []) as Comment[]).map((c): ThreadEntry => ({
      kind: 'comment', id: `c${c.id}`, at: c.createdAt, text: c.body, internal: c.isInternal,
      who: c.authorUserId && c.authorUserId === me ? 'Tú' : c.authorPersonId ? 'Solicitante' : 'Administración',
      mine: !!c.authorUserId && c.authorUserId === me,
    })),
    ...((row.history ?? []) as History[]).map((h, i): ThreadEntry => ({
      kind: 'status', id: `h${i}`, at: h.at,
      text: `${h.from ? `${PQRS_STATUSES[h.from] ?? h.from} → ` : ''}${PQRS_STATUSES[h.to] ?? h.to}${h.notes ? ` · ${h.notes}` : ''}`,
    })),
  ];
  return entries.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

/** Panel del detalle de PQRS: conversación y caja para responder (personal) o comentar (solicitante). */
@Component({
  selector: 'app-pqrs-thread-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe],
  templateUrl: './pqrs-thread-panel.component.html',
  styleUrl: './pqrs-thread-panel.component.scss',
})
export class PqrsThreadPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  private readonly session = inject(SessionService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly text = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(10000)] });
  readonly final = new FormControl(false, { nonNullable: true });
  readonly sending = signal<'response' | 'comment' | 'internal' | null>(null);

  readonly thread = computed(() => buildThread(this.row(), this.session.user()?.id ?? null));
  readonly isOpen = computed(() => !['closed', 'rejected'].includes(this.row().status));
  readonly writable = computed(() => !this.plan.isReadOnly());
  /** Respuesta oficial (cuenta para el plazo y notifica al solicitante). */
  readonly canRespond = computed(() => this.perms.can('pqrs.respond'));
  /** Personal: puede dejar notas internas que el solicitante no ve. */
  readonly canNote = computed(() => this.perms.can(['pqrs.respond', 'pqrs.assign']));
  readonly canComment = computed(() => this.perms.can(['pqrs.create', 'pqrs.respond']));

  send(kind: 'response' | 'comment' | 'internal'): void {
    const body = this.text.value.trim();
    if (this.sending() || !body) {
      this.text.markAsTouched();
      return;
    }
    const id = this.row().id;
    const req =
      kind === 'response'
        ? this.api.post(`/pqrs/${id}/responses`, { responseText: body, isFinal: this.final.value })
        : this.api.post(`/pqrs/${id}/comments`, { body, isInternal: kind === 'internal' });
    this.sending.set(kind);
    req.subscribe({
      next: () => {
        this.sending.set(null);
        this.text.reset('');
        this.final.reset(false);
        this.toast.success(kind === 'response' ? 'Respuesta enviada' : kind === 'internal' ? 'Nota interna guardada' : 'Comentario enviado');
        this.reload()();
      },
      error: (e) => {
        this.sending.set(null);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
