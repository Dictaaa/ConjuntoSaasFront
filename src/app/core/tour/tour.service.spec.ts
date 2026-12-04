import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { SessionService } from '../auth/session.service';
import { PermissionsService } from '../context/permissions.service';
import { PlanFeaturesService } from '../context/plan-features.service';
import { testUser } from '../testing';
import { TourService } from './tour.service';
import { TOURS } from './tours';
import { TASK_TOURS } from './tasks';

describe('TourService', () => {
  let tour: TourService;
  let granted: Set<string>;

  beforeEach(() => {
    localStorage.clear();
    granted = new Set();
    TestBed.configureTestingModule({
      providers: [
        { provide: PermissionsService, useValue: { can: (p?: string | string[]) => !p || (typeof p === 'string' ? granted.has(p) : p.some((c) => granted.has(c))) } },
        { provide: PlanFeaturesService, useValue: { enabled: (f?: string) => !f } },
      ],
    });
    TestBed.inject(SessionService).set(testUser(), []);
    tour = TestBed.inject(TourService);
  });

  afterEach(() => localStorage.clear());

  it('omite los pasos sin permiso o sin la funcionalidad del plan', () => {
    tour.start('admin');
    const withoutRequirements = TOURS.admin.steps.filter((s) => !s.permission && !s.feature).length;
    expect(tour.total()).toBe(withoutRequirements);

    granted.add('units.view');
    tour.start('admin');
    expect(tour.total()).toBe(withoutRequirements + 1);
  });

  it('avanza, retrocede y al terminar queda como visto', () => {
    tour.start('platform');
    expect(tour.isFirst()).toBeTrue();
    tour.next();
    expect(tour.index()).toBe(1);
    tour.prev();
    expect(tour.index()).toBe(0);
    while (!tour.isLast()) tour.next();
    tour.next();
    expect(tour.active()).toBeFalse();
    expect(tour.seen('platform')).toBeTrue();
  });

  it('se muestra solo la primera vez; saltarlo también cuenta como visto', fakeAsync(() => {
    tour.autoStart('portal');
    tick(1000);
    expect(tour.active()).toBeTrue();
    tour.finish();

    tour.autoStart('portal');
    tick(1000);
    expect(tour.active()).toBeFalse();
  }));

  it('lo visto es por usuario', fakeAsync(() => {
    tour.start('gate');
    tour.finish();
    TestBed.inject(SessionService).set(testUser({ id: 'u2' }), []);
    expect(tour.seen('gate')).toBeFalse();
    tour.autoStart('gate');
    tick(1000);
    expect(tour.active()).toBeTrue();
  }));

  it('"Hazlo conmigo": solo con permiso, interactivo y sin marcar el recorrido general como visto', () => {
    expect(tour.startTask('facturar')).toBeFalse();
    expect(tour.active()).toBeFalse();
    expect(tour.tasksFor('admin').map((t) => t.id)).not.toContain('facturar');

    granted.add('invoices.create');
    expect(tour.canRunTask('facturar')).toBeTrue();
    expect(tour.startTask('facturar')).toBeTrue();
    expect(tour.interactive()).toBeTrue();
    expect(tour.taskTitle()).toBe('Generar la facturación del mes');
    expect(tour.step()?.route).toBe('/admin/finanzas/facturas');

    tour.finish();
    expect(tour.interactive()).toBeFalse();
    expect(tour.taskTitle()).toBeNull();
    expect(tour.seen('admin')).toBeFalse();
    expect(tour.startTask('no-existe')).toBeFalse();
  });

  it('los tutoriales de tareas tienen ids únicos y cada paso señala algo o explica', () => {
    const ids = TASK_TOURS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TASK_TOURS) {
      expect(t.steps.length).withContext(t.id).toBeGreaterThan(1);
      // Empieza en su pantalla: o lo lleva (route) o le hace pulsar el menú, visible desde cualquier pantalla.
      const first = t.steps[0];
      expect(!!first.route || !!first.target?.startsWith('nav:')).withContext(`${t.id}: el primer paso lleva a su pantalla`).toBeTrue();
      for (const s of t.steps) expect(s.title && s.text).withContext(t.id).toBeTruthy();
    }
  });
});
