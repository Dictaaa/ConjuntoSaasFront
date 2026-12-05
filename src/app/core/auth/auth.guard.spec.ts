import { environment } from '../../../environments/environment';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable } from 'rxjs';
import { ComplexContextService } from '../context/complex-context.service';
import { errorInterceptor } from '../http/error.interceptor';
import { ToastService } from '../notifications/toast.service';
import { TEST_ROUTES, testMembership, testUser } from '../testing';
import { areaGuard, authGuard, permissionGuard, platformGuard } from './auth.guard';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

const API = environment.apiUrl;
const state = (url: string) => ({ url }) as RouterStateSnapshot;
const route = (data: Record<string, unknown> = {}) => ({ data }) as unknown as ActivatedRouteSnapshot;
const access = (permissions: string[], features: Record<string, boolean> = {}) => ({
  data: { complexId: 'c1', companyId: 'co1', roles: [], permissions, isPlatformAdmin: false, timezone: null,
    subscription: { status: 'active', isLive: true, planCode: 'p', planName: 'P', trialEndsAt: null, currentPeriodEnd: null },
    features: Object.fromEntries(Object.entries(features).map(([k, v]) => [k, { enabled: v, limit: null }])) },
});

describe('Guards', () => {
  let ctrl: HttpTestingController;
  let router: Router;
  let session: SessionService;
  let ctx: ComplexContextService;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    localStorage.clear();
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error', 'success', 'info']);
    TestBed.configureTestingModule({
      providers: [provideRouter(TEST_ROUTES), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(), { provide: ToastService, useValue: toast }],
    });
    ctrl = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    session = TestBed.inject(SessionService);
    ctx = TestBed.inject(ComplexContextService);
  });

  afterEach(() => {
    ctrl.verify();
    localStorage.clear();
  });

  /** Ejecuta un guard en contexto de inyección y devuelve su resultado (resolviendo el observable). */
  const run = (fn: () => unknown): Promise<unknown> => {
    const r = TestBed.runInInjectionContext(fn);
    return isObservable(r) ? firstValueFrom(r as Observable<unknown>) : Promise.resolve(r);
  };
  const url = (r: unknown) => (r instanceof UrlTree ? router.serializeUrl(r) : r);
  const signIn = (roleCode: string, user = testUser()) => {
    TestBed.inject(TokenService).set({ accessToken: 'a', refreshToken: 'r' });
    session.set(user, [testMembership(roleCode)]);
  };

  it('authGuard: sin sesión, al login recordando la ruta', async () => {
    expect(url(await run(() => authGuard(route(), state('/seleccionar-conjunto'))))).toBe('/login?returnUrl=%2Fseleccionar-conjunto');
  });

  it('authGuard: recupera la sesión al recargar y exige cambiar la contraseña', async () => {
    TestBed.inject(TokenService).set({ accessToken: 'a', refreshToken: 'r' });
    const p = run(() => authGuard(route(), state('/seleccionar-conjunto')));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { user: testUser({ mustChangePassword: true }), memberships: [] } });
    expect(url(await p)).toBe('/cambiar-contrasena');
  });

  it('authGuard: un token inválido borra la sesión y manda al login', async () => {
    TestBed.inject(TokenService).set({ accessToken: 'a', refreshToken: 'r' });
    const p = run(() => authGuard(route(), state('/x')));
    ctrl.expectOne(`${API}/auth/me`).flush({ error: { code: 'X' } }, { status: 403, statusText: 'x' });
    expect(url(await p)).toBe('/login?returnUrl=%2Fx');
    expect(TestBed.inject(TokenService).access).toBeNull();
  });

  it('areaGuard: con su rol y conjunto, carga el contexto de acceso y entra', async () => {
    signIn('resident');
    ctx.select('c1');
    const p = run(() => areaGuard('portal')(route(), state('/portal')));
    ctrl.expectOne(`${API}/context`).flush(access(['visitors.view']));
    expect(await p).toBeTrue();
    expect(ctx.access()?.permissions).toEqual(['visitors.view']);
  });

  it('areaGuard: un rol de otra área va a la suya; sin conjunto, a escogerlo', async () => {
    signIn('resident');
    ctx.select('c1');
    expect(url(await run(() => areaGuard('admin')(route(), state('/admin'))))).toBe('/portal');
    ctx.clear();
    expect(url(await run(() => areaGuard('portal')(route(), state('/portal'))))).toBe('/seleccionar-conjunto');
  });

  it('areaGuard: si el conjunto ya no es accesible (403), lo olvida y manda a escoger', async () => {
    signIn('complex_admin');
    ctx.select('c1');
    const p = run(() => areaGuard('admin')(route(), state('/admin')));
    ctrl.expectOne(`${API}/context`).flush({ error: { code: 'COMPLEX_INACTIVE', message: 'Conjunto inactivo' } }, { status: 403, statusText: 'x' });
    expect(url(await p)).toBe('/seleccionar-conjunto');
    expect(ctx.complexId()).toBeNull();
  });

  it('platformGuard: solo superadministradores', async () => {
    signIn('complex_admin');
    ctx.select('c1');
    expect(url(await run(() => platformGuard(route(), state('/platform'))))).toBe('/admin');
    session.set(testUser({ isPlatformAdmin: true }), []);
    expect(await run(() => platformGuard(route(), state('/platform')))).toBeTrue();
  });

  it('permissionGuard: sin el permiso o sin la funcionalidad del plan, avisa y vuelve al inicio del área', async () => {
    signIn('complex_admin');
    ctx.select('c1');
    const loading = firstValueFrom(ctx.loadAccess());
    ctrl.expectOne(`${API}/context`).flush(access(['payroll.view'], { payroll: false }));
    await loading;

    expect(await run(() => permissionGuard(route({ permission: ['units.view', 'payroll.view'] }), state('/admin/x')))).toBeTrue();
    expect(url(await run(() => permissionGuard(route({ permission: 'units.view' }), state('/admin/propiedades?x=1'))))).toBe('/admin');
    expect(toast.error).toHaveBeenCalledWith('No tienes permiso para entrar a esta sección.');
    expect(url(await run(() => permissionGuard(route({ permission: 'payroll.view', feature: 'payroll' }), state('/admin/rrhh/nomina'))))).toBe('/admin');
    expect(toast.error).toHaveBeenCalledWith('Tu plan no incluye esta funcionalidad.');
  });
});
