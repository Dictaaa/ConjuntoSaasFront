import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { ComplexContextService } from '../../../core/context/complex-context.service';
import { SessionService } from '../../../core/auth/session.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { ResourceConfig } from '../resource.models';
import { ResourceActionsComponent } from './resource-actions.component';

const RES: ResourceConfig = {
  endpoint: '/docs',
  permission: 'docs',
  icon: 'box',
  basePath: '/admin/docs',
  labels: { singular: 'doc', plural: 'Docs', withArticle: 'el doc', create: 'Nuevo doc' },
  columns: [],
  form: [],
  title: (r) => r.code,
  actions: [
    {
      key: 'approve', label: 'Aprobar', scope: 'row', permission: 'docs.update',
      visible: (r) => r.status === 'draft',
      confirm: () => ({ title: '¿Aprobar?' }),
      request: (r) => ({ method: 'post', path: `/docs/${r.id}/approve` }),
      successMessage: () => 'Aprobado',
    },
    {
      key: 'cancel', label: 'Anular', scope: 'row', permission: 'docs.void',
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'text', required: true, minLength: 5 }] }],
      request: (r, body) => ({ method: 'post', path: `/docs/${r.id}/void`, body }),
    },
    {
      key: 'rename', label: 'Renombrar', scope: 'row', permission: 'docs.update',
      initial: (r) => ({ code: r.code }),
      form: (r) => [{ title: 'Nombre', fields: [
        { key: 'code', label: 'Código', type: 'text', required: true },
        { key: 'kind', label: r.status === 'draft' ? 'Tipo (borrador)' : 'Tipo', type: 'text', default: 'x' },
      ] }],
      request: (r, body, ctx) => ({ method: 'patch', path: `/docs/${r.id}`, body: { ...body, by: ctx?.userId } }),
    },
    {
      key: 'stats', label: 'Resumen', scope: 'list', permission: 'docs.view', writes: false,
      request: () => ({ method: 'get', path: '/docs/stats' }),
      result: (res) => ({ title: 'Resumen', lines: [`Total: ${res.total}`] }),
    },
  ],
};

const access = (permissions: string[], readOnly = false) => ({
  complexId: 'c1', companyId: 'co', roles: ['complex_admin'], permissions, isPlatformAdmin: false, timezone: 'America/Bogota',
  subscription: { status: (readOnly ? 'past_due' : 'active') as 'active', isLive: !readOnly, planCode: 'p', planName: 'P', trialEndsAt: null, currentPeriodEnd: null },
  features: {},
});

describe('ResourceActionsComponent', () => {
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

  const create = (scope: 'row' | 'list', row: unknown = null) => {
    const fx = TestBed.createComponent(ResourceActionsComponent);
    fx.componentRef.setInput('resource', RES);
    fx.componentRef.setInput('scope', scope);
    fx.componentRef.setInput('row', row);
    fx.detectChanges();
    return fx;
  };

  it('muestra solo las acciones permitidas y visibles para el registro', () => {
    ctx.access.set(access(['docs.update']));
    expect(create('row', { id: 'd1', status: 'draft' }).componentInstance.actions().map((a) => a.key)).toEqual(['approve', 'rename']);
    expect(create('row', { id: 'd1', status: 'done' }).componentInstance.actions().map((a) => a.key)).toEqual(['rename']);
  });

  it('confirma, ejecuta y avisa; emite done para recargar', async () => {
    ctx.access.set(access(['docs.update']));
    spyOn(TestBed.inject(ConfirmService), 'ask').and.resolveTo(true);
    const toast = spyOn(TestBed.inject(ToastService), 'success');
    const fx = create('row', { id: 'd1', status: 'draft' });
    const done = jasmine.createSpy('done');
    fx.componentInstance.done.subscribe(done);

    await fx.componentInstance.run(fx.componentInstance.actions()[0]);
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/docs/d1/approve')).flush({ data: { id: 'd1' } });
    expect(toast).toHaveBeenCalledWith('Aprobado');
    expect(done).toHaveBeenCalled();
  });

  it('con formulario: valida antes de enviar y manda el cuerpo', async () => {
    ctx.access.set(access(['docs.void']));
    const fx = create('row', { id: 'd1', status: 'issued' });
    const c = fx.componentInstance;
    await c.run(c.actions()[0]);
    expect(c.formOpen()).toBeTrue();

    c.submitForm(); // vacío: no envía
    http.expectNone((r) => r.url.endsWith('/void'));
    c.form()!.group.patchValue({ reason: 'Duplicada por error' });
    c.submitForm();
    const req = http.expectOne((r) => r.url.endsWith('/docs/d1/void'));
    expect(req.request.body).toEqual({ reason: 'Duplicada por error' });
    req.flush({ data: {} });
    expect(c.formOpen()).toBeFalse();
  });

  it('formulario según el registro: valores iniciales, defaults y usuario actual en la petición', async () => {
    ctx.access.set(access(['docs.update']));
    const c = create('row', { id: 'd1', status: 'draft', code: 'A-1' }).componentInstance;
    await c.run(c.actions().find((a) => a.key === 'rename')!);
    expect(c.form()!.group.getRawValue()).toEqual({ code: 'A-1', kind: 'x' });
    expect(c.form()!.fields[1].label).toBe('Tipo (borrador)');
    c.submitForm();
    const req = http.expectOne((r) => r.method === 'PATCH' && r.url.endsWith('/docs/d1'));
    expect(req.request.body).toEqual({ code: 'A-1', kind: 'x', by: 'u' });
    req.flush({ data: {} });
  });

  it('acción de solo lectura: disponible en modo solo lectura y muestra el resultado', async () => {
    ctx.access.set(access(['docs.view', 'docs.update'], true));
    const c = create('list').componentInstance;
    expect(c.actions().map((a) => a.key)).toEqual(['stats']);
    await c.run(c.actions()[0]);
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/docs/stats')).flush({ data: { total: 7 } });
    expect(c.resultOpen()).toBeTrue();
    expect(c.result()?.lines).toEqual(['Total: 7']);
  });
});
