import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, of, shareReplay, tap, throwError } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { ApiService } from '../http/api.service';
import { Membership } from '../../shared/models/membership';
import { AccessContext } from './access-context.models';

const KEY = 'cj.complex';

/** Conjunto activo: de aquí sale el header X-Complex-Id de cada petición y el contexto de acceso (permisos y plan). */
@Injectable({ providedIn: 'root' })
export class ComplexContextService {
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  readonly complexId = signal<string | null>(this.read());

  /** Permisos, roles y plan del conjunto activo (GET /context). null hasta que se carga. */
  readonly access = signal<AccessContext | null>(null);
  private inflight: { id: string; obs: Observable<AccessContext> } | null = null;

  /** Membresías que pertenecen a un conjunto (las de empresa/plataforma no tienen complex). */
  readonly complexMemberships = computed(() => this.session.memberships().filter((m) => !!m.complex));

  /** Membresía activa (null si no hay conjunto elegido o ya no es válido). */
  readonly active = computed<Membership | null>(
    () => this.complexMemberships().find((m) => m.complex!.id === this.complexId()) ?? null,
  );

  /** Zona horaria para mostrar fechas: la del conjunto, si no la del usuario, si no Bogotá. */
  readonly timezone = computed(() => this.access()?.timezone || this.session.user()?.timezone || 'America/Bogota');

  select(complexId: string): void {
    if (complexId !== this.complexId()) this.access.set(null);
    this.complexId.set(complexId);
    try { localStorage.setItem(KEY, complexId); } catch { /* sin storage */ }
  }

  clear(): void {
    this.complexId.set(null);
    this.access.set(null);
    try { localStorage.removeItem(KEY); } catch { /* sin storage */ }
  }

  /** Tras login/me: conserva el conjunto guardado si sigue siendo válido; si no, elige solo cuando es obvio. */
  autoSelect(): void {
    const list = this.complexMemberships();
    if (list.some((m) => m.complex!.id === this.complexId())) return;
    if (list.length === 1) return this.select(list[0].complex!.id);
    const def = list.find((m) => m.isDefault);
    if (def) return this.select(def.complex!.id);
    this.clear();
  }

  /** Carga (una sola vez por conjunto) los permisos y el plan del conjunto activo. */
  loadAccess(force = false): Observable<AccessContext> {
    const id = this.complexId();
    if (!id) return throwError(() => new Error('NO_ACTIVE_COMPLEX'));
    const cur = this.access();
    if (!force && cur?.complexId === id) return of(cur);
    if (this.inflight?.id === id) return this.inflight.obs;

    const obs = this.api.get<AccessContext>('/context').pipe(
      // Si mientras tanto cambiaron de conjunto, no pisar el contexto nuevo con el viejo
      tap((a) => { if (this.complexId() === a.complexId) this.access.set(a); }),
      finalize(() => { if (this.inflight?.id === id) this.inflight = null; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.inflight = { id, obs };
    return obs;
  }

  private read(): string | null {
    try { return localStorage.getItem(KEY); } catch { return null; }
  }
}
