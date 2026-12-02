import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { InboxArea, InboxNotification, NotificationService, notificationLink } from '../../../../core/notifications/notification.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { NOTIFICATION_CHANNELS, NOTIFICATION_TYPES } from '../../../../shared/catalogs/labels';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

const PAGE_SIZE = 20;

export const NOTIFICATION_ICONS: Record<string, string> = {
  announcement: 'campaign',
  emergency: 'emergency_home',
  maintenance: 'build',
  payment_reminder: 'payments',
  reservation: 'event',
  visitor: 'person_pin',
  package: 'package_2',
  pqrs: 'forum',
  expiration: 'event_busy',
  assembly: 'groups',
  system: 'info',
  other: 'notifications',
};

/** Canales que el usuario puede elegir (SMS no se ofrece) y tipos configurables (las emergencias siempre llegan). */
export const PREF_CHANNELS = ['in_app', 'email', 'whatsapp', 'push'];
export const PREF_TYPES = Object.keys(NOTIFICATION_TYPES).filter((t) => t !== 'emergency');

interface Preference { notificationType: string; channel: string; isEnabled: boolean }

/** Matriz tipo × canal a partir de las preferencias guardadas (sin fila = activado). */
export function preferenceMatrix(rows: Preference[]): Record<string, Record<string, boolean>> {
  const m: Record<string, Record<string, boolean>> = {};
  for (const t of PREF_TYPES) m[t] = Object.fromEntries(PREF_CHANNELS.map((c) => [c, true]));
  for (const p of rows) if (m[p.notificationType] && p.channel in m[p.notificationType]) m[p.notificationType][p.channel] = p.isEnabled;
  return m;
}

/** /admin/notificaciones y /portal/notificaciones: bandeja personal y preferencias de aviso. */
@Component({
  selector: 'app-notifications-inbox',
  standalone: true,
  imports: [PageHeaderComponent, EmptyStateComponent, LoadingComponent, DateTimePipe],
  templateUrl: './notifications-inbox.page.html',
  styleUrl: './notifications-inbox.page.scss',
})
export class NotificationsInboxPage implements OnInit {
  private readonly inbox = inject(NotificationService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly plan = inject(PlanFeaturesService);

  /** Desde data de la ruta: define a dónde lleva cada notificación. */
  readonly area = input<InboxArea>('admin');

  readonly types: Partial<Record<string, string>> = NOTIFICATION_TYPES;
  readonly typeKeys = Object.keys(NOTIFICATION_TYPES);
  readonly icons: Partial<Record<string, string>> = NOTIFICATION_ICONS;
  readonly channels = NOTIFICATION_CHANNELS;
  readonly prefChannels = PREF_CHANNELS;
  readonly prefTypes = PREF_TYPES;

  readonly view = signal<'inbox' | 'prefs'>('inbox');
  readonly onlyUnread = signal(false);
  readonly type = signal<string>('');
  readonly items = signal<InboxNotification[] | null>(null);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loadingMore = signal(false);
  readonly error = signal(false);
  readonly unread = this.inbox.unread;
  readonly hasMore = computed(() => (this.items()?.length ?? 0) < this.total());

  readonly prefs = signal<Record<string, Record<string, boolean>> | null>(null);
  readonly prefsError = signal(false);
  readonly savingPrefs = signal(false);
  readonly readOnly = this.plan.isReadOnly;

  ngOnInit(): void {
    this.load();
    this.inbox.refreshCount();
  }

  load(): void {
    this.items.set(null);
    this.error.set(false);
    this.page.set(1);
    this.fetch(1);
  }

  more(): void {
    if (this.loadingMore() || !this.hasMore()) return;
    this.loadingMore.set(true);
    this.fetch(this.page() + 1);
  }

  private fetch(page: number): void {
    this.inbox.list({ page, limit: PAGE_SIZE, unread: this.onlyUnread(), type: this.type() }).subscribe({
      next: (p) => {
        this.items.set(page === 1 ? p.data : [...(this.items() ?? []), ...p.data]);
        this.total.set(p.meta.total);
        this.page.set(page);
        this.loadingMore.set(false);
      },
      error: () => {
        this.loadingMore.set(false);
        if (page === 1) this.error.set(true);
      },
    });
  }

  setUnread(v: boolean): void {
    this.onlyUnread.set(v);
    this.load();
  }

  setType(v: string): void {
    this.type.set(v);
    this.load();
  }

  link(n: InboxNotification): string | null {
    return notificationLink(n, this.area());
  }

  /** Abre la notificación: la marca leída y, si tiene registro asociado, navega a él. */
  open(n: InboxNotification): void {
    const to = this.link(n);
    if (!n.readAt) {
      this.inbox.markRead(n.id).subscribe({
        next: (r) => this.patch(n.id, { readAt: r?.readAt ?? new Date().toISOString() }),
        error: () => undefined,
      });
    }
    if (to) this.router.navigateByUrl(to);
  }

  markAll(): void {
    this.inbox.markAllRead().subscribe({
      next: () => {
        const now = new Date().toISOString();
        if (this.onlyUnread()) this.load();
        else this.items.update((list) => (list ?? []).map((n) => (n.readAt ? n : { ...n, readAt: now })));
        this.toast.success('Todas las notificaciones quedaron leídas');
      },
      error: (e) => isApiError(e) && e.status < 500 && e.status !== 403 && this.toast.error(e.message),
    });
  }

  private patch(id: string, changes: Partial<InboxNotification>): void {
    this.items.update((list) => (list ?? []).map((n) => (n.id === id ? { ...n, ...changes } : n)));
  }

  // Preferencias

  showPrefs(): void {
    this.view.set('prefs');
    if (this.prefs()) return;
    this.prefsError.set(false);
    this.api.get<Preference[]>('/notifications/preferences').subscribe({
      next: (rows) => this.prefs.set(preferenceMatrix(rows ?? [])),
      error: () => this.prefsError.set(true),
    });
  }

  toggle(type: string, channel: string): void {
    this.prefs.update((m) => (m ? { ...m, [type]: { ...m[type], [channel]: !m[type][channel] } } : m));
  }

  savePrefs(): void {
    const m = this.prefs();
    if (!m || this.savingPrefs()) return;
    const preferences = PREF_TYPES.flatMap((t) => PREF_CHANNELS.map((c) => ({ notificationType: t, channel: c, isEnabled: m[t][c] })));
    this.savingPrefs.set(true);
    this.api.put<Preference[]>('/notifications/preferences', { preferences }).subscribe({
      next: () => {
        this.savingPrefs.set(false);
        this.toast.success('Preferencias guardadas');
      },
      error: (e) => {
        this.savingPrefs.set(false);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
