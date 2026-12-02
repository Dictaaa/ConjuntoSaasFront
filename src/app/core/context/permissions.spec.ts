import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { permissionGuard } from '../auth/auth.guard';
import { User } from '../../shared/models/user';
import { AccessContext } from './access-context.models';
import { ComplexContextService } from './complex-context.service';
import { PermissionsService } from './permissions.service';
import { PlanFeaturesService } from './plan-features.service';

const user = (isPlatformAdmin = false): User => ({
  id: 'u1', email: 'a@b.co', firstName: 'Ana', lastName: 'Gómez', phone: null, avatarUrl: null,
  locale: 'es-CO', timezone: 'America/Bogota', isPlatformAdmin, mfaEnabled: false, mustChangePassword: false,
});

const access = (over: Partial<AccessContext> = {}): AccessContext => ({
  complexId: 'c1', companyId: 'co1', roles: ['accountant'], permissions: ['invoices.view', 'payments.view'],
  isPlatformAdmin: false, timezone: null,
  subscription: { status: 'active', isLive: true, planCode: 'starter', planName: 'Starter', trialEndsAt: null, currentPeriodEnd: null },
  features: { assemblies: { enabled: true, limit: null }, payroll: { enabled: false, limit: null } },
  ...over,
});

describe('Permisos y plan', () => {
  let perms: PermissionsService;
  let plan: PlanFeaturesService;
  let ctx: ComplexContextService;
  let session: SessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    perms = TestBed.inject(PermissionsService);
    plan = TestBed.inject(PlanFeaturesService);
    ctx = TestBed.inject(ComplexContextService);
    session = TestBed.inject(SessionService);
    session.set(user(), []);
    ctx.access.set(access());
  });

  it('can(): basta uno de varios permisos; sin requisito siempre pasa', () => {
    expect(perms.can('invoices.view')).toBeTrue();
    expect(perms.can('payroll.view')).toBeFalse();
    expect(perms.can(['payroll.view', 'payments.view'])).toBeTrue();
    expect(perms.can(undefined)).toBeTrue();
    expect(perms.can([])).toBeTrue();
  });

  it('el superadmin pasa todos los permisos y funcionalidades', () => {
    session.set(user(true), []);
    expect(perms.can('payroll.view')).toBeTrue();
    expect(plan.enabled('payroll')).toBeTrue();
  });

  it('enabled(): respeta las funcionalidades del plan', () => {
    expect(plan.enabled('assemblies')).toBeTrue();
    expect(plan.enabled('payroll')).toBeFalse();
    expect(plan.enabled('map_builder')).toBeFalse();
  });

  it('isReadOnly cuando la suscripción no está vigente', () => {
    expect(plan.isReadOnly()).toBeFalse();
    ctx.access.set(access({ subscription: { ...access().subscription!, status: 'suspended', isLive: false } }));
    expect(plan.isReadOnly()).toBeTrue();
  });

  it('cambiar de conjunto descarta el contexto de acceso anterior', () => {
    ctx.select('otro');
    expect(ctx.access()).toBeNull();
  });

  describe('permissionGuard', () => {
    const run = (data: Record<string, unknown>, url: string) =>
      TestBed.runInInjectionContext(() =>
        permissionGuard({ data } as unknown as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
      );

    it('deja pasar con el permiso', () => {
      expect(run({ permission: 'invoices.view' }, '/admin/finanzas/facturas')).toBeTrue();
    });

    it('sin permiso vuelve al inicio del área', () => {
      const r = run({ permission: 'payroll.view' }, '/admin/rrhh/nomina?x=1');
      expect(r instanceof UrlTree).toBeTrue();
      expect((r as UrlTree).toString()).toBe('/admin');
    });

    it('bloquea si el plan no incluye la funcionalidad aunque tenga el permiso', () => {
      ctx.access.set(access({ permissions: ['payroll.view'] }));
      const r = run({ permission: 'payroll.view', feature: 'payroll' }, '/admin/rrhh/nomina');
      expect(r instanceof UrlTree).toBeTrue();
    });
  });
});
