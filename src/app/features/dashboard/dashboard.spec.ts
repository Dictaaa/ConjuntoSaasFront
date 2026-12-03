import { PORTAL_SHORTCUTS, PORTAL_WIDGETS, portalIntro } from '../portal/portal-dashboard.config';
import { MyUnit, relationLabel, unitRights } from '../portal/pages/my-property/my-property.component';
import { ADMIN_SHORTCUTS, ADMIN_WIDGETS, pctOf } from './admin-dashboard.config';
import { visibleWidgets } from './dashboard.models';

const unit = (p: Partial<MyUnit>): MyUnit => ({
  id: 'u1', code: 'T1-101', number: '101', kind: 'apartment', coefficient: null, building: null, isOwner: false, residentType: null,
  canAuthorizeVisits: false, canMakeReservations: false, canReceivePackages: false, ...p,
});

describe('Tableros', () => {
  it('solo dibuja los bloques que devolvió el backend, en el orden de la configuración', () => {
    const cards = visibleWidgets(ADMIN_WIDGETS, { pqrs: { open: 2, overdue: 0, unassigned: 1, newThisWeek: 0 }, finance: null, documents: { expiring: 1, expired: 0 } });
    expect(cards.map((c) => c.widget.key)).toEqual(['pqrs', 'documents']);
    expect(visibleWidgets(ADMIN_WIDGETS, null)).toEqual([]);
  });

  it('los indicadores sin dato no se muestran y el tono refleja el estado', () => {
    const [card] = visibleWidgets(ADMIN_WIDGETS, { pqrs: { open: 3, overdue: 2, unassigned: null, newThisWeek: 0 } });
    expect(card.stats.map((s) => s.label)).toEqual(['Abiertas', 'Vencidas', 'Nuevas (7 días)']);
    expect(card.stats[1].tone).toBe('danger');
  });

  it('ocupación en porcentaje y desglose por estado ordenado', () => {
    expect(pctOf(3, 4)).toBe(75);
    expect(pctOf(1, 0)).toBe(0);
    const [card] = visibleWidgets(ADMIN_WIDGETS, { occupancy: { total: 10, occupied: 7, vacant: 3, byStatus: { vacant: 3, owner_occupied: 7 } } });
    expect(card.stats[1].value).toBe('70 %');
    expect(card.items.map((i) => i.meta)).toEqual(['7', '3']);
  });

  it('sin asamblea programada muestra el mensaje vacío; con una, enlaza a su detalle', () => {
    const w = ADMIN_WIDGETS.find((x) => x.key === 'assembly')!;
    expect(w.items!({ next: null })).toEqual([]);
    expect(w.items!({ next: { id: 'a1', title: 'Ordinaria', status: 'convened', firstCallAt: null } })[0].link).toEqual(['/admin/asambleas', 'a1']);
  });

  it('los accesos rápidos que crean algo se marcan para ocultarse en solo lectura', () => {
    expect([...ADMIN_SHORTCUTS, ...PORTAL_SHORTCUTS].every((s) => s.writes && !!s.permission)).toBeTrue();
  });
});

describe('Inicio del portal', () => {
  it('saldo a favor solo si existe; al día sin próxima factura', () => {
    const [card] = visibleWidgets(PORTAL_WIDGETS, { account: { totalBalance: 0, overdueBalance: 0, creditBalance: 0, nextInvoice: null } });
    expect(card.stats.map((s) => s.label)).toEqual(['Saldo pendiente', 'Vencido']);
    expect(card.stats[0].tone).toBe('success');
    expect(card.items).toEqual([]);
  });

  it('avisa si la cuenta no tiene viviendas', () => {
    expect(portalIntro({ asOf: '', unitCount: 0, blocks: {} })).toContain('no está asociada');
    expect(portalIntro({ asOf: '', unitCount: 2, blocks: {} })).toBeNull();
  });

  it('relación con la vivienda y lo que puede hacer en ella', () => {
    expect(relationLabel({ isOwner: true, residentType: null })).toBe('Propietario');
    expect(relationLabel({ isOwner: true, residentType: 'owner' })).toBe('Propietario y residente');
    expect(relationLabel({ isOwner: true, residentType: 'tenant' })).toBe('Propietario · Arrendatario');
    expect(relationLabel({ isOwner: false, residentType: 'family_member' })).toBe('Familiar');
    expect(unitRights(unit({ canAuthorizeVisits: true, canReceivePackages: true }))).toEqual(['Autorizar visitas', 'Recibir correspondencia']);
  });
});
