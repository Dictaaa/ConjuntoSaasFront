import { FormSection, ResourceConfig } from '../../shared/crud/resource.models';
import { statusDef } from '../../shared/ui/status-badge/status-catalog';
import { visibleWidgets } from '../dashboard/dashboard.models';
import { adminStatus } from './components/platform-admins-panel/platform-admins-panel.component';
import { featuresPayload } from './components/plan-features-panel/plan-features-panel.component';
import { PLATFORM_WIDGETS } from './platform-dashboard.config';
import {
  COMPANIES_RESOURCE, COMPLEXES_RESOURCE, PLANS_RESOURCE, PLATFORM_USERS_RESOURCE, SUBSCRIPTIONS_RESOURCE,
  limitLabel, subscriptionPayload, taxIdLabel,
} from './platform.resources';
import { PLATFORM_ROUTES } from './platform.routes';

const keys = (s: FormSection[]) => s.flatMap((x) => x.fields).map((f) => f.key);
const action = (r: ResourceConfig, key: string) => r.actions!.find((a) => a.key === key)!;
const visible = (r: ResourceConfig, row: any) => r.actions!.filter((a) => !a.visible || a.visible(row)).map((a) => a.key);

describe('Plataforma: empresas y conjuntos', () => {
  it('identificación con dígito de verificación', () => {
    expect(taxIdLabel({ taxIdType: 'NIT', taxId: '900123456', taxIdDv: '7' })).toBe('NIT 900123456-7');
    expect(taxIdLabel({ taxIdType: 'CC', taxId: '1020' })).toBe('Cédula de ciudadanía 1020');
    expect(taxIdLabel({ taxId: null })).toBeNull();
  });

  it('el plan inicial solo se escoge al crear y vacío no se envía', () => {
    const planField = COMPANIES_RESOURCE.form.flatMap((s) => s.fields).find((f) => f.key === 'planId')!;
    expect(planField.createOnly).toBeTrue();
    expect(COMPANIES_RESOURCE.toPayload!({ legalName: 'ABC', planId: null }, 'create')).toEqual({ legalName: 'ABC' });
    expect(COMPANIES_RESOURCE.toPayload!({ legalName: 'ABC', planId: 'p1' }, 'create')).toEqual({ legalName: 'ABC', planId: 'p1' });
  });

  it('nuevo conjunto desde la empresa llega con la empresa escogida; abrir suscripción solo sin una vigente', () => {
    const c = { id: 'c1', currentSubscription: { status: 'active' } };
    const go = action(COMPANIES_RESOURCE, 'new-complex');
    expect(go.link!(c)).toEqual(['/platform/conjuntos', 'nuevo']);
    expect(go.linkParams!(c)).toEqual({ companyId: 'c1' });
    expect(visible(COMPANIES_RESOURCE, c)).not.toContain('new-subscription');
    expect(visible(COMPANIES_RESOURCE, { ...c, currentSubscription: { status: 'canceled' } })).toContain('new-subscription');
    expect(visible(COMPANIES_RESOURCE, { ...c, currentSubscription: null })).toContain('new-subscription');
  });

  it('invitar administrador apunta a la empresa o al conjunto', () => {
    const body = { email: 'a@b.co', firstName: 'Ana', lastName: '' };
    expect(action(COMPANIES_RESOURCE, 'invite-admin').request!({ id: 'c1' }, body)).toEqual(
      { method: 'post', path: '/platform/companies/c1/admins', body: { email: 'a@b.co', firstName: 'Ana', lastName: null } });
    expect(action(COMPLEXES_RESOURCE, 'invite-admin').request!({ id: 'x1' }, body).path).toBe('/platform/complexes/x1/admins');
    expect(adminStatus({ status: 'active', userStatus: 'pending' })).toBe('pending');
    expect(adminStatus({ status: 'suspended', userStatus: 'active' })).toBe('suspended');
  });

  it('la empresa de un conjunto no cambia al editarlo', () => {
    const company = COMPLEXES_RESOURCE.form.flatMap((s) => s.fields).find((f) => f.key === 'companyId')!;
    expect(company.createOnly).toBeTrue();
    expect(COMPLEXES_RESOURCE.toPayload!({ name: 'X', companyId: null }, 'edit')).toEqual({ name: 'X' });
  });
});

describe('Plataforma: suscripciones y planes', () => {
  it('formulario → cuerpo: sin precio usa el del plan; la fecha de prueba solo si inicia en prueba', () => {
    expect(subscriptionPayload({ companyId: 'c', planId: 'p', status: 'trialing', price: '', discountPct: '10', trialEndsAt: null }, 'create'))
      .toEqual({ companyId: 'c', planId: 'p', status: 'trialing', discountPct: 10 });
    expect(subscriptionPayload({ status: 'active', trialEndsAt: '2026-12-31', price: '149000' }, 'create')).toEqual({ status: 'active', price: 149000 });
  });

  it('acciones según el estado', () => {
    expect(visible(SUBSCRIPTIONS_RESOURCE, { status: 'trialing' })).toEqual(['activate', 'suspend', 'change-plan', 'cancel']);
    expect(visible(SUBSCRIPTIONS_RESOURCE, { status: 'active' })).toEqual(['renew', 'past-due', 'suspend', 'change-plan', 'cancel']);
    expect(visible(SUBSCRIPTIONS_RESOURCE, { status: 'canceled' })).toEqual([]);
    expect(SUBSCRIPTIONS_RESOURCE.editable instanceof Function && SUBSCRIPTIONS_RESOURCE.editable({ status: 'expired' })).toBeFalse();
  });

  it('cancelar al final del periodo solo se ofrece con la suscripción activa', () => {
    const cancel = action(SUBSCRIPTIONS_RESOURCE, 'cancel');
    const form = cancel.form as (r: any) => FormSection[];
    expect(keys(form({ status: 'active' }))).toEqual(['reason', 'atPeriodEnd']);
    expect(keys(form({ status: 'past_due' }))).toEqual(['reason']);
    expect(cancel.request!({ id: 's1' }, { reason: 'Cierre' }).body).toEqual({ reason: 'Cierre' });
  });

  it('planes: el código no se edita y los límites vacíos son ilimitados', () => {
    expect(PLANS_RESOURCE.toPayload!({ code: 'pro', name: 'Pro', priceMonthly: '100' }, 'edit')).toEqual({ name: 'Pro', priceMonthly: 100 });
    expect(limitLabel(null)).toBe('Ilimitado');
    expect(limitLabel(5)).toBe('5');
    expect(featuresPayload([{ featureKey: 'payroll', name: '', module: null, description: null, isEnabled: true, limitValue: '' as unknown as null }]))
      .toEqual({ features: [{ featureKey: 'payroll', isEnabled: true, limitValue: null }] });
  });

  it('estados en femenino para suscripciones', () => {
    expect(statusDef('active', 'sub').label).toBe('Activa');
    expect(statusDef('past_due', 'sub').label).toBe('En mora');
    expect(statusDef('blocked', 'user').tone).toBe('danger');
  });
});

describe('Plataforma: usuarios, rutas y resumen', () => {
  it('nadie se bloquea ni se quita el rol a sí mismo', () => {
    const self = { status: 'active', isPlatformAdmin: true, isSelf: true };
    expect(visible(PLATFORM_USERS_RESOURCE, self)).toEqual([]);
    expect(visible(PLATFORM_USERS_RESOURCE, { ...self, isSelf: false })).toEqual(['revoke-admin', 'block', 'disable']);
    expect(visible(PLATFORM_USERS_RESOURCE, { status: 'pending', isPlatformAdmin: false, hasPassword: false })).toEqual(['resend', 'grant-admin', 'disable']);
    expect(visible(PLATFORM_USERS_RESOURCE, { status: 'blocked', isPlatformAdmin: false })).toEqual(['activate', 'disable']);
  });

  it('planes va antes del detalle de la suscripción y las páginas provisionales ya no existen', () => {
    const paths = PLATFORM_ROUTES.map((r) => r.path);
    expect(paths).toEqual(['', 'empresas', 'conjuntos', 'planes', 'suscripciones', 'suscripciones/planes', 'usuarios']);
  });

  it('el resumen dibuja ingresos, clientes y lo que requiere atención', () => {
    const cards = visibleWidgets(PLATFORM_WIDGETS, {
      revenue: { mrr: 500000, arr: 6000000, atRisk: 0, byPlan: [{ plan: 'Pro', n: 2, mrr: 500000 }] },
      attention: { items: [{ id: 's1', status: 'trialing', company: 'ABC', trialEndsAt: '2026-12-08T00:00:00Z' }] },
    });
    expect(cards.map((c) => c.widget.key)).toEqual(['revenue', 'attention']);
    expect(cards[0].items[0].meta).toContain('2 empresa(s)');
    expect(cards[1].items[0].link).toEqual(['/platform/suscripciones', 's1']);
  });
});
