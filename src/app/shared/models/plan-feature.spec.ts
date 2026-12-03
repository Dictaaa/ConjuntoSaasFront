import { DestroyRef } from '@angular/core';
import { attentionOf } from '../../features/platform/platform-dashboard.config';
import { DynamicForm } from '../crud/dynamic-form';
import { SubscriptionInfo, subscriptionNotice } from './plan-feature';

const sub = (p: Partial<SubscriptionInfo>): SubscriptionInfo => ({
  status: 'active', isLive: true, planCode: 'p', planName: 'P', trialEndsAt: null, currentPeriodEnd: null, ...p,
});
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

describe('Vencimiento de la suscripción', () => {
  it('avisa la prueba por vencer, los días de gracia y el solo lectura', () => {
    expect(subscriptionNotice(sub({ currentPeriodEnd: inDays(30), daysLeft: 35 }))).toBeNull();
    expect(subscriptionNotice(sub({ currentPeriodEnd: inDays(3), daysLeft: 8 }))!.tone).toBe('info');
    const trial = subscriptionNotice(sub({ status: 'trialing', trialEndsAt: inDays(2), serviceEndsAt: inDays(2), daysLeft: 2 }))!;
    expect(trial.tone).toBe('info');
    expect(trial.text).toContain('termina en 2 días');
    const grace = subscriptionNotice(sub({ status: 'past_due', currentPeriodEnd: inDays(-2), serviceEndsAt: inDays(3), inGrace: true, daysLeft: 3 }))!;
    expect(grace.tone).toBe('warning');
    expect(grace.text).toContain('Quedan 3 días de gracia');
    const cut = subscriptionNotice(sub({ isLive: false, currentPeriodEnd: inDays(-6), serviceEndsAt: inDays(-1) }))!;
    expect([cut.tone, cut.icon]).toEqual(['danger', 'lock']);
    expect(cut.text).toContain('El servicio venció');
    expect(subscriptionNotice(sub({ status: 'suspended', isLive: false }))!.text).toContain('no está vigente');
    expect(subscriptionNotice(null)!.tone).toBe('danger');
  });

  it('la plataforma distingue sin servicio, en gracia, prueba por vencer y en mora', () => {
    expect(attentionOf({ status: 'active', live: false, serviceEndsAt: inDays(-1) }).badge.label).toBe('Sin servicio');
    expect(attentionOf({ status: 'active', live: true, currentPeriodEnd: inDays(-1), serviceEndsAt: inDays(4) }).badge.label).toBe('En gracia');
    expect(attentionOf({ status: 'trialing', live: true, trialEndsAt: inDays(3) }).badge.label).toBe('Prueba por vencer');
    expect(attentionOf({ status: 'past_due', live: true, currentPeriodEnd: inDays(2) }).badge.label).toBe('En mora');
  });

  it('un campo de una funcionalidad que el plan no incluye no se muestra ni se envía', () => {
    const sections = [{ title: 'Canales', fields: [
      { key: 'sendEmail', label: 'Correo', type: 'boolean' as const, default: true },
      { key: 'sendWhatsapp', label: 'WhatsApp', type: 'boolean' as const, default: true, feature: 'whatsapp' },
    ] }];
    const destroy = { onDestroy: () => () => undefined } as unknown as DestroyRef;
    const without = new DynamicForm(sections, 'create', null, destroy, { hasFeature: () => false });
    expect(without.isVisible(sections[0].fields[1])).toBeFalse();
    expect(without.payload()).toEqual({ sendEmail: true });
    const withIt = new DynamicForm(sections, 'create', null, destroy, { hasFeature: (f) => f === 'whatsapp' });
    expect(withIt.payload()).toEqual({ sendEmail: true, sendWhatsapp: true });
  });
});
