import { Injectable, computed, inject, signal } from '@angular/core';
import { SessionService } from '../../core/auth/session.service';
import { PermissionsService } from '../../core/context/permissions.service';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { TourService } from '../../core/tour/tour.service';
import { GUIDES, START_HERE, guideById } from './help.guides';
import { Guide, HelpArea } from './help.models';

/**
 * Centro de ayuda: guías que el usuario puede ver (según permisos y plan) y su avance en "Empieza aquí",
 * guardado en este navegador por usuario.
 */
@Injectable({ providedIn: 'root' })
export class HelpService {
  private readonly session = inject(SessionService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  private readonly tour = inject(TourService);

  /** Sube al marcar una guía, para que `done` se vuelva a leer. */
  private readonly rev = signal(0);

  /** Guías completadas por el usuario en sesión (cambia solo al cambiar de usuario o al marcar una). */
  readonly done = computed<ReadonlySet<string>>(() => {
    this.rev();
    const key = this.key();
    try {
      const ids: unknown = key ? JSON.parse(localStorage.getItem(key) ?? '[]') : [];
      return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set<string>();
    }
  });

  private allowed(g: Guide): boolean {
    return this.perms.can(g.permission) && this.plan.enabled(g.feature);
  }

  guidesFor(area: HelpArea): Guide[] {
    return GUIDES.filter((g) => g.area === area && this.allowed(g));
  }

  guide(id: string): Guide | null {
    const g = guideById(id);
    return g && this.allowed(g) ? g : null;
  }

  startHere(area: HelpArea): Guide[] {
    return START_HERE[area].map((id) => this.guide(id)).filter((g): g is Guide => !!g);
  }

  /** Búsqueda por título, resumen, categoría y texto de los pasos (sin tildes ni mayúsculas). */
  search(area: HelpArea, query: string): Guide[] {
    const words = norm(query).split(/\s+/).filter(Boolean);
    const list = this.guidesFor(area);
    if (!words.length) return list;
    return list.filter((g) => {
      const hay = norm([g.title, g.summary, g.category, ...g.steps.map((s) => `${s.title} ${s.text}`)].join(' '));
      return words.every((w) => hay.includes(w));
    });
  }

  /** ¿Tiene tutorial interactivo "Hazlo conmigo"? */
  hasTask(id: string): boolean {
    return this.tour.canRunTask(id);
  }

  isDone(id: string): boolean {
    return this.done().has(id);
  }

  toggleDone(id: string, value = !this.isDone(id)): void {
    const next = new Set(this.done());
    if (value) next.add(id);
    else next.delete(id);
    this.save(next);
    this.rev.update((n) => n + 1);
  }

  // ---------- Persistencia ----------

  private key(): string | null {
    const id = this.session.user()?.id;
    return id ? `help.done.${id}` : null;
  }

  private save(ids: ReadonlySet<string>): void {
    const key = this.key();
    try {
      if (key) localStorage.setItem(key, JSON.stringify([...ids]));
    } catch {
      /* sin almacenamiento (modo privado estricto): el avance no se guarda */
    }
  }
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
