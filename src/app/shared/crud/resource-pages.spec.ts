import { environment } from '../../../environments/environment';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { errorInterceptor } from '../../core/http/error.interceptor';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { ComplexContextService } from '../../core/context/complex-context.service';
import { SessionService } from '../../core/auth/session.service';
import { ResourceConfig } from './resource.models';
import { ResourceListPage } from './resource-list/resource-list.page';
import { ResourceFormPage } from './resource-form/resource-form.page';

const RES: ResourceConfig = {
  endpoint: '/things',
  permission: 'things',
  icon: 'box',
  basePath: '/admin/cosas',
  labels: { singular: 'cosa', plural: 'Cosas', withArticle: 'la cosa', create: 'Nueva cosa' },
  columns: [{ key: 'code', header: 'Código', sortable: true }],
  filters: [{ key: 'kind', label: 'Tipo', type: 'select', options: [{ value: 'a', label: 'A' }] }],
  form: [{ title: 'Datos', fields: [
    { key: 'code', label: 'Código', type: 'text', required: true },
    { key: 'size', label: 'Tamaño', type: 'decimal' },
  ] }],
  title: (r) => r.code,
};

const access = (permissions: string[]) => ({
  complexId: 'c1', companyId: 'co', roles: ['complex_admin'], permissions, isPlatformAdmin: false, timezone: 'America/Bogota',
  subscription: { status: 'active' as const, isLive: true, planCode: 'p', planName: 'P', trialEndsAt: null, currentPeriodEnd: null },
  features: {},
});

describe('Páginas del motor CRUD', () => {
  let http: HttpTestingController;
  let ctx: ComplexContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    ctx = TestBed.inject(ComplexContextService);
    TestBed.inject(SessionService).set({ id: 'u', email: 'a@b.co', firstName: 'A', lastName: 'B', phone: null, avatarUrl: null, locale: 'es-CO',
      timezone: 'America/Bogota', isPlatformAdmin: false, mfaEnabled: false, mustChangePassword: false }, []);
  });

  afterEach(() => http.verify());

  it('listado: pide la página, filtra, y muestra acciones solo con permiso', () => {
    ctx.access.set(access(['things.view', 'things.update']));
    const fx = TestBed.createComponent(ResourceListPage);
    fx.componentRef.setInput('resource', RES);
    fx.detectChanges();

    http.expectOne((r) => r.url.endsWith('/things') && r.params.get('page') === '1' && r.params.get('limit') === '25')
      .flush({ data: [{ id: '1', code: 'X-1' }], meta: { page: 1, limit: 25, total: 1, pages: 1 } });
    fx.detectChanges();
    const el: HTMLElement = fx.nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Cosas');
    expect(el.textContent).toContain('1 cosa');
    expect(el.querySelector('a[aria-label="Editar X-1"]')).not.toBeNull();
    expect(el.querySelector('button[aria-label="Eliminar X-1"]')).toBeNull(); // sin things.delete
    expect(el.textContent).not.toContain('Nueva cosa');                        // sin things.create

    const select = el.querySelector<HTMLSelectElement>('.filter select')!;
    select.value = 'a';
    select.dispatchEvent(new Event('change'));
    http.expectOne((r) => r.params.get('kind') === 'a').flush({ data: [], meta: { page: 1, limit: 25, total: 0, pages: 0 } });
  });

  it('formulario: valida, crea con POST y lleva al detalle', () => {
    ctx.access.set(access(['things.create']));
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fx = TestBed.createComponent(ResourceFormPage);
    fx.componentRef.setInput('resource', RES);
    fx.detectChanges();
    const page = fx.componentInstance;

    page.submit(); // vacío: no envía
    http.expectNone(`${environment.apiUrl}/things`);
    page.form()!.group.patchValue({ code: 'N-1', size: '2,5' });
    page.form()!.group.markAsDirty();
    expect(page.hasPendingChanges()).toBeTrue();
    page.submit();

    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/things'));
    expect(req.request.body).toEqual({ code: 'N-1', size: 2.5 });
    req.flush({ data: { id: '99', code: 'N-1' } });
    expect(nav).toHaveBeenCalledWith(['/admin/cosas', '99']);
    expect(page.hasPendingChanges()).toBeFalse();
  });

  it('formulario: los errores del backend quedan en su campo', () => {
    ctx.access.set(access(['things.create']));
    const fx = TestBed.createComponent(ResourceFormPage);
    fx.componentRef.setInput('resource', RES);
    fx.detectChanges();
    const page = fx.componentInstance;
    page.form()!.group.patchValue({ code: 'DUP' });
    page.submit();
    http.expectOne((r) => r.method === 'POST').flush(
      { error: { code: 'BAD_REQUEST', message: 'Datos inválidos', details: [{ field: 'code', message: 'Ya existe' }] } },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(page.form()!.group.get('code')!.errors).toEqual({ server: 'Ya existe' });
    expect(page.generalErrors()).toEqual([]);
    expect(page.saving()).toBeFalse();
  });

  it('editar: carga el registro y envía solo los cambios con PATCH', () => {
    ctx.access.set(access(['things.update']));
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fx = TestBed.createComponent(ResourceFormPage);
    fx.componentRef.setInput('resource', RES);
    fx.componentRef.setInput('id', '7');
    fx.detectChanges();
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/things/7')).flush({ data: { id: '7', code: 'E-7', size: '10.00' } });
    const page = fx.componentInstance;
    expect(page.title()).toBe('Editar E-7');
    const size = page.form()!.group.get('size')!;
    size.setValue('11'); size.markAsDirty();
    page.submit();
    const req = http.expectOne((r) => r.method === 'PATCH' && r.url.endsWith('/things/7'));
    expect(req.request.body).toEqual({ size: 11 });
    req.flush({ data: { id: '7' } });
  });
});
