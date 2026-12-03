import { flag } from '../../shared/crud/resource.models';
import { FEE_SCHEDULES_RESOURCE, INVOICES_RESOURCE, PAYMENTS_RESOURCE, RECEIVABLES_RESOURCE, itemTotal } from './finance.resources';

const action = (res: typeof INVOICES_RESOURCE, key: string) => res.actions!.find((a) => a.key === key)!;

describe('Configuración de Finanzas', () => {
  it('total de un ítem: cantidad × valor − descuento, más IVA', () => {
    expect(itemTotal({ quantity: 2, unitPrice: 100000, discountAmount: 20000, taxRate: 19 })).toBeCloseTo(214200);
    expect(itemTotal({ unitPrice: '50000' })).toBe(50000); // cantidad por defecto 1
  });

  it('facturas: solo el borrador se edita, elimina o emite; no se anula con pagos aplicados', () => {
    const draft = { id: 'i1', status: 'draft', amountPaid: '0' };
    const issued = { id: 'i2', status: 'issued', amountPaid: '0' };
    const partial = { id: 'i3', status: 'partially_paid', amountPaid: '1000' };
    expect(flag(INVOICES_RESOURCE.editable, draft)).toBeTrue();
    expect(flag(INVOICES_RESOURCE.editable, issued)).toBeFalse();
    expect(flag(INVOICES_RESOURCE.deletable, issued)).toBeFalse();

    expect(action(INVOICES_RESOURCE, 'issue').visible!(draft)).toBeTrue();
    expect(action(INVOICES_RESOURCE, 'issue').visible!(issued)).toBeFalse();
    expect(action(INVOICES_RESOURCE, 'void').visible!(issued)).toBeTrue();
    expect(action(INVOICES_RESOURCE, 'void').visible!(partial)).toBeFalse();
    expect(action(INVOICES_RESOURCE, 'void').request!(issued, { reason: 'Error de digitación' }))
      .toEqual({ method: 'post', path: '/invoices/i2/void', body: { reason: 'Error de digitación' } });
  });

  it('generar mes: envía el mes como número y resume el resultado', () => {
    const gen = action(INVOICES_RESOURCE, 'generate-monthly');
    expect(gen.request!(null, { year: 2026, month: '12', feeConceptId: 'f', issue: false }).body)
      .toEqual({ year: 2026, month: 12, feeConceptId: 'f', issue: false });
    const r = gen.result!({ period: { year: 2026, month: 12 }, dueDate: '2026-12-10', created: 40, skipped: 2, totalBilled: '12000000.00', warnings: ['T1-101: monto cero'] }, null);
    expect(r.lines[0]).toBe('Periodo: Diciembre de 2026');
    expect(r.lines).toContain('Facturas creadas: 40');
    expect(r.warnings).toEqual(['T1-101: monto cero']);
  });

  it('pagos: confirmar/rechazar solo pendientes, reversar solo confirmados', () => {
    const pending = { id: 'p1', status: 'pending', amount: '100000' };
    const confirmed = { id: 'p2', status: 'confirmed', amount: '100000' };
    expect(action(PAYMENTS_RESOURCE, 'confirm').visible!(pending)).toBeTrue();
    expect(action(PAYMENTS_RESOURCE, 'reject').visible!(confirmed)).toBeFalse();
    expect(action(PAYMENTS_RESOURCE, 'reverse').visible!(confirmed)).toBeTrue();
    expect(action(PAYMENTS_RESOURCE, 'confirm').successMessage!({ unappliedAmount: '20000.00' }, pending)).toContain('saldo a favor');
    expect(flag(PAYMENTS_RESOURCE.editable, confirmed)).toBeFalse();
    expect(flag(PAYMENTS_RESOURCE.deletable, confirmed)).toBeFalse();
  });

  it('tarifas: la vista previa no escribe y lista el valor por inmueble', () => {
    const preview = action(FEE_SCHEDULES_RESOURCE, 'preview');
    expect(preview.writes).toBeFalse();
    expect(preview.request!({ id: 's1' }, {})).toEqual({ method: 'get', path: '/fee-schedules/s1/preview' });
    const r = preview.result!({ totals: { units: 1, monthlyBilled: '350000.00', expectedTotal: null, coefficientSum: null }, warnings: [], items: [{ code: 'T1-101', amount: '350000.00' }] }, null);
    expect(r.items?.[0].label).toBe('T1-101');
  });

  it('cartera: es un reporte que lleva al estado de cuenta', () => {
    expect(RECEIVABLES_RESOURCE.creatable).toBeFalse();
    expect(RECEIVABLES_RESOURCE.permissions?.view).toBe('invoices.create');
    expect((RECEIVABLES_RESOURCE.rowLink as (r: unknown) => unknown)({ unit_id: 'u1' })).toEqual(['/admin/finanzas/estado-cuenta', 'u1']);
  });
});
