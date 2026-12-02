import { Injectable, computed, inject, signal } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { Membership } from '../../shared/models/membership';

const KEY = 'cj.complex';

/** Conjunto activo: de aquí sale el header X-Complex-Id de cada petición. */
@Injectable({ providedIn: 'root' })
export class ComplexContextService {
  private readonly session = inject(SessionService);

  readonly complexId = signal<string | null>(this.read());

  /** Membresías que pertenecen a un conjunto (las de empresa/plataforma no tienen complex). */
  readonly complexMemberships = computed(() => this.session.memberships().filter((m) => !!m.complex));

  /** Membresía activa (null si no hay conjunto elegido o ya no es válido). */
  readonly active = computed<Membership | null>(
    () => this.complexMemberships().find((m) => m.complex!.id === this.complexId()) ?? null,
  );

  select(complexId: string): void {
    this.complexId.set(complexId);
    try { localStorage.setItem(KEY, complexId); } catch { /* sin storage */ }
  }

  clear(): void {
    this.complexId.set(null);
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

  private read(): string | null {
    try { return localStorage.getItem(KEY); } catch { return null; }
  }
}