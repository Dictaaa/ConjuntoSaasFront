import { environment } from '../../../environments/environment';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { SessionService } from '../auth/session.service';
import { TokenService } from '../auth/token.service';
import { ComplexContextService } from '../context/complex-context.service';
import { TEST_ROUTES, flushPromises, testUser } from '../testing';
import { authInterceptor } from './auth.interceptor';
import { complexInterceptor } from './complex.interceptor';

const API = environment.apiUrl;
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('Interceptores de autenticación y conjunto', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let tokens: TokenService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(TEST_ROUTES), provideHttpClient(withInterceptors([authInterceptor, complexInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
    tokens.set({ accessToken: 'a1', refreshToken: 'r1' });
  });

  afterEach(() => {
    ctrl.verify();
    localStorage.clear();
  });

  /** Responde las peticiones de refresh que haya (la del candado llega después de una vuelta de promesas). */
  const answerRefresh = async (body: object, status = 200) => {
    let reqs = ctrl.match(`${API}/auth/refresh`);
    for (let i = 0; !reqs.length && i < 50; i++) {
      await flushPromises();
      reqs = ctrl.match(`${API}/auth/refresh`);
    }
    reqs.forEach((r) => (status === 200 ? r.flush(body) : r.flush(body, { status, statusText: 'x' })));
    return reqs;
  };

  it('agrega el Bearer a la API, pero no a login ni a otros dominios', () => {
    http.get(`${API}/units`).subscribe();
    http.post(`${API}/auth/login`, {}).subscribe();
    http.get('https://otro.com/x').subscribe();
    expect(ctrl.expectOne(`${API}/units`).request.headers.get('Authorization')).toBe('Bearer a1');
    expect(ctrl.expectOne(`${API}/auth/login`).request.headers.has('Authorization')).toBeFalse();
    expect(ctrl.expectOne('https://otro.com/x').request.headers.has('Authorization')).toBeFalse();
  });

  it('agrega X-Complex-Id con un conjunto activo, nunca en /auth', () => {
    TestBed.inject(ComplexContextService).select('c1');
    http.get(`${API}/units`).subscribe();
    http.get(`${API}/auth/me`).subscribe();
    expect(ctrl.expectOne(`${API}/units`).request.headers.get('X-Complex-Id')).toBe('c1');
    expect(ctrl.expectOne(`${API}/auth/me`).request.headers.has('X-Complex-Id')).toBeFalse();
  });

  it('ante un 401 renueva el token una sola vez y repite las peticiones con el nuevo', async () => {
    const results: unknown[] = [];
    http.get(`${API}/a`).subscribe((r) => results.push(r));
    http.get(`${API}/b`).subscribe((r) => results.push(r));
    ctrl.expectOne(`${API}/a`).flush(null, unauthorized);
    ctrl.expectOne(`${API}/b`).flush(null, unauthorized);

    const refreshes = await answerRefresh({ data: { accessToken: 'a2', refreshToken: 'r2' } });
    expect(refreshes.length).toBe(1);
    await flushPromises();
    expect(refreshes[0].request.body).toEqual({ refreshToken: 'r1' });
    expect(tokens.access).toBe('a2');
    expect(tokens.refresh).toBe('r2');

    const retried = ctrl.match((r) => r.url === `${API}/a` || r.url === `${API}/b`);
    expect(retried.map((r) => r.request.headers.get('Authorization'))).toEqual(['Bearer a2', 'Bearer a2']);
    retried.forEach((r) => r.flush({ ok: true }));
    expect(results.length).toBe(2);
  });

  it('si otra pestaña ya renovó el token mientras la petición iba en camino, reintenta sin refrescar', () => {
    http.get(`${API}/a`).subscribe();
    const first = ctrl.expectOne(`${API}/a`);
    tokens.set({ accessToken: 'a-otra', refreshToken: 'r-otra' }); // la otra pestaña rotó
    first.flush(null, unauthorized);
    ctrl.expectNone(`${API}/auth/refresh`);
    expect(ctrl.expectOne(`${API}/a`).request.headers.get('Authorization')).toBe('Bearer a-otra');
  });

  it('dentro del candado, si otra pestaña rotó el refresh, usa sus tokens sin llamar al backend', async () => {
    const auth = TestBed.inject(AuthService);
    const p = firstValueFrom(auth.refresh()); // vio r1
    tokens.set({ accessToken: 'a-otra', refreshToken: 'r-otra' }); // antes de obtener el candado
    expect(await p).toBe('a-otra');
    ctrl.expectNone(`${API}/auth/refresh`);
  });

  it('los 401 de negocio (credenciales, MFA) no intentan renovar', () => {
    let err: any;
    http.get(`${API}/x`).subscribe({ error: (e) => (err = e) });
    ctrl.expectOne(`${API}/x`).flush({ error: { code: 'INVALID_MFA_CODE' } }, unauthorized);
    ctrl.expectNone(`${API}/auth/refresh`);
    expect(err.status).toBe(401);
  });

  it('si la renovación falla, cierra la sesión local', async () => {
    const session = TestBed.inject(SessionService);
    session.set(testUser(), []);
    let failed = false;
    http.get(`${API}/a`).subscribe({ error: () => (failed = true) });
    ctrl.expectOne(`${API}/a`).flush(null, unauthorized);
    await answerRefresh({ error: { code: 'REFRESH_TOKEN_REUSED' } }, 401);
    for (let i = 0; !failed && i < 50; i++) await flushPromises();
    expect(failed).toBeTrue();
    expect(tokens.access).toBeNull();
    expect(tokens.refresh).toBeNull();
    expect(session.isAuthenticated()).toBeFalse();
  });

  it('si otra pestaña cierra la sesión, esta también sale', () => {
    const session = TestBed.inject(SessionService);
    TestBed.inject(AuthService); // registra el oyente
    session.set(testUser(), []);
    window.dispatchEvent(new StorageEvent('storage', { key: 'cj.refresh', newValue: null }));
    expect(session.isAuthenticated()).toBeFalse();
  });
});
