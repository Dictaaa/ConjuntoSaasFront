import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from './api.service';
import { errorInterceptor } from './error.interceptor';
import { ApiError } from '../../shared/models/api-error';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list(): envía page/limit/sort/search/filtros y omite los vacíos', () => {
    api.list('/units', { page: 2, limit: 50, sort: { field: 'code', direction: 'desc' }, search: ' torre ', filters: { status: 'active', towerId: '' } })
      .subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/units'));
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('50');
    expect(req.request.params.get('sort')).toBe('code:desc');
    expect(req.request.params.get('search')).toBe('torre');
    expect(req.request.params.get('status')).toBe('active');
    expect(req.request.params.has('towerId')).toBeFalse();
    req.flush({ data: [], meta: { page: 2, limit: 50, total: 0, pages: 0 } });
  });

  it('list(): conserva meta de la respuesta paginada y normaliza listas sin meta', () => {
    let a: unknown; let b: unknown;
    api.list('/a').subscribe((p) => (a = p));
    api.list('/b').subscribe((p) => (b = p));
    http.expectOne((r) => r.url.endsWith('/a')).flush({ data: [{ id: 1 }], meta: { page: 1, limit: 25, total: 1, pages: 1 } });
    http.expectOne((r) => r.url.endsWith('/b')).flush({ data: [{ id: 1 }, { id: 2 }] });
    expect(a).toEqual({ data: [{ id: 1 }], meta: { page: 1, limit: 25, total: 1, pages: 1 } });
    expect(b).toEqual({ data: [{ id: 1 }, { id: 2 }], meta: { page: 1, limit: 2, total: 2, pages: 1 } });
  });
});

describe('errorInterceptor con descargas', () => {
  it('lee el JSON de error que llega como Blob', (done) => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    const api = TestBed.inject(ApiService);
    const http = TestBed.inject(HttpTestingController);
    api.blob('/reports/x').subscribe({
      error: (e: ApiError) => {
        expect(e.status).toBe(404);
        expect(e.code).toBe('NOT_FOUND');
        expect(e.message).toBe('Reporte no encontrado');
        done();
      },
    });
    const body = new Blob([JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Reporte no encontrado' } })], { type: 'application/json' });
    http.expectOne((r) => r.url.endsWith('/reports/x')).flush(body, { status: 404, statusText: 'Not Found' });
  });
});
