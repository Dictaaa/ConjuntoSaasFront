import { notificationLink } from '../../core/notifications/notification.service';
import { ResourceConfig } from '../../shared/crud/resource.models';
import {
  BANK_ACCOUNTS_RESOURCE, EXPENSES_RESOURCE, EXPENSE_PAYMENTS_RESOURCE, confirmedPayments, expensePayload, expenseTotal, isOverdue,
} from './expenses.resources';
import { FINANCE_ROUTES } from './finance.routes';

const action = (res: ResourceConfig, key: string) => res.actions!.find((a) => a.key === key)!;
const visible = (key: string, row: any) => action(EXPENSES_RESOURCE, key).visible!(row);

describe('Gastos', () => {
  it('ciclo: borrador → aprobar → pagar; se anula sin pagos y se reversa con pagos', () => {
    expect(visible('approve', { status: 'draft' })).toBeTrue();
    expect(visible('pay', { status: 'draft' })).toBeFalse();
    expect(visible('pay', { status: 'approved' })).toBeTrue();
    expect(visible('pay', { status: 'partially_paid' })).toBeTrue();
    expect(visible('pay', { status: 'paid' })).toBeFalse();
    const paid = { status: 'partially_paid', expensePayments: [{ id: 'p1', status: 'confirmed' }, { id: 'p2', status: 'reversed' }] };
    expect(confirmedPayments(paid).map((p) => p.id)).toEqual(['p1']);
    expect(visible('void', paid)).toBeFalse();
    expect(visible('void', { status: 'approved', expensePayments: [] })).toBeTrue();
    expect(visible('reverse-payment', paid)).toBeTrue();
    expect((EXPENSES_RESOURCE.editable as (r: any) => boolean)({ status: 'approved' })).toBeFalse();
    expect((EXPENSES_RESOURCE.deletable as (r: any) => boolean)({ status: 'draft' })).toBeTrue();
  });

  it('el pago propone el saldo y no deja pasar de él', () => {
    const row = { id: 'e1', status: 'approved', balance: '150000.00' };
    const pay = action(EXPENSES_RESOURCE, 'pay');
    expect(pay.initial!(row)['amount']).toBe(150000);
    const form = (pay.form as (r: any) => any[])(row);
    expect(form[0].fields.find((f: any) => f.key === 'amount').max).toBe(150000);
    expect(pay.request!(row, { amount: '50000', paymentDate: '2026-12-03', paymentMethod: 'check', bankAccountId: '', reference: 'CH-9', notes: '' }).body).toEqual({
      amount: 50000, paymentDate: '2026-12-03', paymentMethod: 'check', bankAccountId: null, reference: 'CH-9', notes: null,
    });
  });

  it('reversar envía el pago escogido en la ruta', () => {
    const row = { id: 'e1', expensePayments: [{ id: 'p1', status: 'confirmed', paymentNumber: 'CE-1', amount: '10', paymentDate: '2026-12-01' }] };
    const rev = action(EXPENSES_RESOURCE, 'reverse-payment');
    expect(rev.initial!(row)).toEqual({ paymentId: 'p1' });
    expect(rev.request!(row, { paymentId: 'p1', reason: 'Pago duplicado' })).toEqual({ method: 'post', path: '/expenses/e1/payments/p1/reverse', body: { reason: 'Pago duplicado' } });
  });

  it('formulario → cuerpo: vacíos como null y sin fecha (la pone el backend)', () => {
    const body = expensePayload({ description: 'Aseo', expenseCategoryId: '', expenseDate: '', dueDate: '', subtotal: 100, taxTotal: '', withholdingTotal: null }, 'create');
    expect(body).toEqual({ description: 'Aseo', expenseCategoryId: null, dueDate: null, subtotal: 100, taxTotal: 0, withholdingTotal: 0 });
    expect(expenseTotal({ subtotal: 100, taxTotal: 19, withholdingTotal: 4 })).toBe(115);
  });

  it('vencido: por pagar con vencimiento anterior a hoy', () => {
    expect(isOverdue({ status: 'approved', dueDate: '2026-12-01' }, '2026-12-03')).toBeTrue();
    expect(isOverdue({ status: 'paid', dueDate: '2026-12-01' }, '2026-12-03')).toBeFalse();
    expect(isOverdue({ status: 'approved', dueDate: null }, '2026-12-03')).toBeFalse();
  });

  it('egresos: solo consulta y cada fila lleva a su gasto', () => {
    expect(EXPENSE_PAYMENTS_RESOURCE.creatable).toBeFalse();
    expect((EXPENSE_PAYMENTS_RESOURCE.rowLink as (r: any) => unknown[])({ expenseId: 'e1' })).toEqual(['/admin/finanzas/gastos', 'e1']);
  });

  it('cuentas: vacíos como null y saldo inicial numérico', () => {
    expect(BANK_ACCOUNTS_RESOURCE.toPayload!({ bankName: 'Caja menor', accountType: 'cash', accountNumber: '', openingBalance: '' }, 'create')).toEqual({
      bankName: 'Caja menor', accountType: 'cash', accountNumber: null, openingBalance: 0,
    });
  });

  it('rutas: egresos, categorías y cuentas antes del detalle del gasto; notificaciones al gasto', () => {
    const gastos = FINANCE_ROUTES.find((r) => r.path === 'gastos')!;
    const paths = gastos.children!.map((c) => c.path);
    expect(paths.slice(0, 3)).toEqual(['egresos', 'categorias', 'cuentas']);
    expect(paths.indexOf(':id')).toBeGreaterThan(2);
    expect(notificationLink({ entityType: 'expenses', entityId: 'e1' }, 'admin')).toBe('/admin/finanzas/gastos/e1');
  });
});
