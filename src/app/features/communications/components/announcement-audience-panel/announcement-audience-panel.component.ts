import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';

interface AudiencePreview {
  total: number;
  withEmail: number;
  withWhatsapp: number;
  people: { id: string; fullName: string; email: string | null; mobile: string | null; whatsapp: string | null }[];
}

interface Recipient {
  id: string;
  deliveredAt: string | null;
  readAt: string | null;
  readConfirmedAt: string | null;
  person?: { id: string; fullName: string; documentNumber: string | null } | null;
}

interface RecipientsReport {
  stats: { total: number; delivered: number; read: number; confirmed: number; pending: number; requiresReadConfirmation: boolean };
  recipients: Recipient[];
}

/** Porcentaje entero (0 si no hay base). */
export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

/**
 * Panel del detalle (solo personal): antes de publicar, a quiénes llegará (GET /audience);
 * después, quién lo recibió, leyó y confirmó (GET /recipients).
 */
@Component({
  selector: 'app-announcement-audience-panel',
  standalone: true,
  imports: [DateTimePipe, EmptyStateComponent, LoadingComponent],
  templateUrl: './announcement-audience-panel.component.html',
  styleUrl: './announcement-audience-panel.component.scss',
})
export class AnnouncementAudiencePanelComponent {
  private readonly api = inject(ApiService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly sent = computed(() => ['published', 'archived'].includes(this.row().status));
  readonly preview = signal<AudiencePreview | null>(null);
  readonly report = signal<RecipientsReport | null>(null);
  readonly error = signal(false);
  readonly onlyPending = signal(false);
  readonly pct = pct;

  readonly shown = computed(() => {
    const r = this.report();
    if (!r) return [];
    if (!this.onlyPending()) return r.recipients;
    return r.recipients.filter((x) => (r.stats.requiresReadConfirmation ? !x.readConfirmedAt : !x.readAt));
  });

  constructor() {
    // Se recarga cuando cambia el comunicado (p. ej. tras publicarlo o editar la audiencia).
    effect(() => {
      const r = this.row();
      const key = `${r.id}|${r.status}|${r.updatedAt}`;
      untracked(() => this.load(key));
    });
  }

  private lastKey = '';
  load(key = this.lastKey): void {
    this.lastKey = key;
    const id = this.row().id;
    this.error.set(false);
    if (this.sent()) {
      this.report.set(null);
      this.api.get<RecipientsReport>(`/announcements/${id}/recipients`).subscribe({ next: (r) => this.report.set(r), error: () => this.error.set(true) });
    } else {
      this.preview.set(null);
      this.api.get<AudiencePreview>(`/announcements/${id}/audience`).subscribe({ next: (p) => this.preview.set(p), error: () => this.error.set(true) });
    }
  }
}
