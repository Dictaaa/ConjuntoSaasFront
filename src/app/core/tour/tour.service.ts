import { Injectable, computed, inject, signal } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { PermissionsService } from '../context/permissions.service';
import { PlanFeaturesService } from '../context/plan-features.service';
import { TaskTour, TourArea, TourStep } from './tour.models';
import { TOURS } from './tours';
import { TASK_TOURS, taskTour } from './tasks';

/**
 * Recorridos guiados:
 *  - El recorrido general de cada área se muestra solo la primera vez y se repite con el botón de ayuda. Lo ya visto
 *    se guarda en este navegador (localStorage), por usuario y área.
 *  - Los tutoriales de tareas ("Hazlo conmigo") recorren pantallas reales y dejan usar lo resaltado (interactive).
 *  - highlight() resalta un elemento suelto (lo usa el asistente para mostrar dónde está algo).
 */
@Injectable({ providedIn: 'root' })
export class TourService {
  private readonly session = inject(SessionService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  private readonly area = signal<TourArea | null>(null);
  private readonly steps = signal<TourStep[]>([]);
  readonly index = signal(0);
  /** Título del tutorial de tarea en curso (null en el recorrido general). */
  readonly taskTitle = signal<string | null>(null);
  /** En los tutoriales de tareas el usuario puede pulsar y escribir en lo resaltado. */
  readonly interactive = signal(false);

  readonly active = computed(() => this.steps().length > 0);
  readonly step = computed<TourStep | null>(() => (this.active() ? this.steps()[this.index()] ?? null : null));
  readonly total = computed(() => this.steps().length);
  readonly isFirst = computed(() => this.index() === 0);
  readonly isLast = computed(() => this.index() === this.steps().length - 1);

  private readonly allowed = (s: { permission?: TourStep['permission']; feature?: TourStep['feature'] }) =>
    this.perms.can(s.permission) && this.plan.enabled(s.feature);

  /** Inicia el recorrido del área (solo los pasos que el usuario puede ver). */
  start(area: TourArea): void {
    this.run(TOURS[area].steps.filter(this.allowed), { area });
  }

  /** Tutoriales de tareas que este usuario puede hacer en un área. */
  tasksFor(area: TourArea): TaskTour[] {
    return TASK_TOURS.filter((t) => t.area === area && this.allowed(t));
  }

  canRunTask(id: string): boolean {
    const t = taskTour(id);
    return !!t && this.allowed(t);
  }

  /** Inicia un tutorial "Hazlo conmigo". Devuelve false si no existe o el usuario no puede hacer esa tarea. */
  startTask(id: string): boolean {
    const t = taskTour(id);
    if (!t || !this.allowed(t)) return false;
    this.run(t.steps.filter(this.allowed), { title: t.title, interactive: true });
    return true;
  }

  /** Resalta uno o varios elementos sin que cuente como recorrido visto. */
  highlight(steps: TourStep[]): void {
    this.run(steps, {});
  }

  private run(steps: TourStep[], opts: { area?: TourArea; title?: string; interactive?: boolean }): void {
    if (!steps.length) return;
    this.area.set(opts.area ?? null);
    this.taskTitle.set(opts.title ?? null);
    this.interactive.set(!!opts.interactive);
    this.steps.set(steps);
    this.index.set(0);
  }

  /** Primera visita del usuario al área: lo inicia si no lo ha visto (ni lo ha saltado). */
  autoStart(area: TourArea): void {
    if (this.active() || this.seen(area)) return;
    // Espera a que el menú y la página terminen de pintarse para poder resaltar los elementos.
    setTimeout(() => {
      if (!this.active() && !this.seen(area) && this.session.user()) this.start(area);
    }, 700);
  }

  next(): void {
    if (this.isLast()) this.finish();
    else this.index.update((i) => i + 1);
  }

  prev(): void {
    if (!this.isFirst()) this.index.update((i) => i - 1);
  }

  /** Termina o salta: el recorrido general ya no se vuelve a mostrar solo. */
  finish(): void {
    const area = this.area();
    if (area) this.markSeen(area);
    this.area.set(null);
    this.taskTitle.set(null);
    this.interactive.set(false);
    this.steps.set([]);
    this.index.set(0);
  }

  // ---------- Persistencia ----------

  private key(area: TourArea): string | null {
    const userId = this.session.user()?.id;
    return userId ? `tour.${area}.v${TOURS[area].version}.${userId}` : null;
  }

  seen(area: TourArea): boolean {
    const key = this.key(area);
    try {
      return !key || localStorage.getItem(key) === 'done';
    } catch {
      return true; // sin almacenamiento (modo privado estricto): no insistir
    }
  }

  private markSeen(area: TourArea): void {
    const key = this.key(area);
    try {
      if (key) localStorage.setItem(key, 'done');
    } catch {
      /* sin almacenamiento: no pasa nada */
    }
  }
}
