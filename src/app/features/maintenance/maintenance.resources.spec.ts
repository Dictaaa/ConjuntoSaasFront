import { notificationLink } from '../../core/notifications/notification.service';
import { FormSection } from '../../shared/crud/resource.models';
import { lineTotal } from './components/work-order-costs-panel/work-order-costs-panel.component';
import {
  ASSETS_RESOURCE,
  MAINTENANCE_PLANS_RESOURCE,
  MAINTENANCE_REQUESTS_RESOURCE,
  WORK_ORDERS_RESOURCE,
  checklistRows,
  everyLabel,
} from './maintenance.resources';
import { bars } from './pages/maintenance-dashboard/maintenance-dashboard.page';

const action = (res: typeof WORK_ORDERS_RESOURCE, key: string) => res.actions!.find((a) => a.key === key)!;
const formOf = (res: typeof WORK_ORDERS_RESOURCE, key: string, row: any): FormSection[] => {
  const f = action(res, key).form!;
  return typeof f === 'function' ? f(row) : f;
};
const keys = (sections: FormSection[]) => sections.flatMap((s) => s.fields.map((f) => f.key));

describe('Configuración de mantenimiento', () => {
  it('las acciones de la orden siguen la máquina de estados del backend', () => {
    const wo = (key: string, status: string) => action(WORK_ORDERS_RESOURCE, key).visible!({ status });
    expect(wo('start', 'assigned')).toBeTrue();
    expect(wo('start', 'draft')).toBeFalse();
    expect(wo('resume', 'on_hold')).toBeTrue();
    expect(wo('complete', 'in_progress')).toBeTrue();
    expect(wo('verify', 'completed')).toBeTrue();
    expect(wo('rework', 'verified')).toBeFalse();
    expect(wo('schedule', 'in_progress')).toBeFalse();
    expect(wo('cancel', 'completed')).toBeFalse();
    expect((WORK_ORDERS_RESOURCE.deletable as (r: any) => boolean)({ status: 'assigned' })).toBeFalse();
  });

  it('completar ofrece "aunque falten tareas" solo si hay pendientes (y solo a la administración)', () => {
    const pending = formOf(WORK_ORDERS_RESOURCE, 'complete', { progress: { tasksDone: 1, tasksTotal: 3 } });
    expect(keys(pending)).toContain('acceptPendingTasks');
    expect(pending[0].fields.find((f) => f.key === 'acceptPendingTasks')!.permission).toBe('work_orders.assign');
    expect(keys(formOf(WORK_ORDERS_RESOURCE, 'complete', { progress: { tasksDone: 3, tasksTotal: 3 } }))).not.toContain('acceptPendingTasks');
  });

  it('cancelar ofrece saltar el ciclo solo si la orden viene de un plan', () => {
    expect(keys(formOf(WORK_ORDERS_RESOURCE, 'cancel', { maintenancePlanId: 'p1' }))).toContain('advancePlan');
    expect(keys(formOf(WORK_ORDERS_RESOURCE, 'cancel', { maintenancePlanId: null }))).not.toContain('advancePlan');
  });

  it('generar gasto: orden completada, sin gasto y con costo', () => {
    const v = action(WORK_ORDERS_RESOURCE, 'expense').visible!;
    expect(v({ status: 'verified', expenseId: null, finalCost: '150000.00' })).toBeTrue();
    expect(v({ status: 'verified', expenseId: 'e1', finalCost: '150000.00' })).toBeFalse();
    expect(v({ status: 'completed', expenseId: null, finalCost: '0.00' })).toBeFalse();
  });

  it('asignar precarga el personal y el proveedor actuales', () => {
    const init = action(WORK_ORDERS_RESOURCE, 'assign').initial!({ workOrderAssignments: [{ employeeId: 'e1', role: 'lead', id: 'x' }], assignedProviderId: 'pr1' });
    expect(init).toEqual({ assignees: [{ employeeId: 'e1', role: 'lead' }], providerId: 'pr1' });
  });

  it('el formulario de edición no incluye personal ni tareas (van por sus acciones)', () => {
    expect(keys(WORK_ORDERS_RESOURCE.form)).toContain('assignees');
    expect(keys(WORK_ORDERS_RESOURCE.editForm!)).not.toContain('assignees');
    expect(keys(WORK_ORDERS_RESOURCE.editForm!)).not.toContain('tasks');
  });

  it('solicitudes: aprobar, convertir (tipo según prioridad) y rechazar', () => {
    const req = (key: string, status: string) => action(MAINTENANCE_REQUESTS_RESOURCE, key).visible!({ status });
    expect(req('approve', 'open')).toBeTrue();
    expect(req('convert', 'open')).toBeFalse();
    expect(req('convert', 'approved')).toBeTrue();
    expect(req('reject', 'converted')).toBeFalse();
    const orderType = (priority: string) => formOf(MAINTENANCE_REQUESTS_RESOURCE, 'convert', { priority })[0].fields.find((f) => f.key === 'orderType')!.default;
    expect(orderType('emergency')).toBe('emergency');
    expect(orderType('high')).toBe('corrective');
  });

  it('planes: equipo o categoría obligatorio, frecuencia legible y checklist editable', () => {
    const fields = MAINTENANCE_PLANS_RESOURCE.form.flatMap((s) => s.fields);
    const asset = fields.find((f) => f.key === 'assetId')!;
    expect(asset.requiredWhen!({ categoryId: null })).toBeTrue();
    expect(asset.requiredWhen!({ categoryId: 'c1' })).toBeFalse();
    expect(everyLabel({ intervalValue: 1, intervalUnit: 'month' })).toBe('Cada mes');
    expect(everyLabel({ intervalValue: 3, intervalUnit: 'month' })).toBe('Cada 3 meses');
    expect(everyLabel({ intervalValue: 2, intervalUnit: 'week' })).toBe('Cada 2 semanas');
    expect(checklistRows(['Lubricar', { description: 'Revisar cables' }])).toEqual([{ description: 'Lubricar' }, { description: 'Revisar cables' }]);
    expect(MAINTENANCE_PLANS_RESOURCE.toForm!({ checklist: ['A'] })['checklist']).toEqual([{ description: 'A' }]);
  });

  it('crear orden desde un equipo la asocia al equipo', () => {
    const req = action(ASSETS_RESOURCE, 'work-order').request!({ id: 'a1', name: 'Bomba' }, { title: 'Revisión' });
    expect(req).toEqual({ method: 'post', path: '/work-orders', body: { title: 'Revisión', assetId: 'a1' } });
  });

  it('las notificaciones de órdenes llevan a la orden', () => {
    expect(notificationLink({ entityType: 'work_orders', entityId: 'w1' }, 'admin')).toBe('/admin/mantenimiento/ordenes/w1');
  });

  it('costos y barras del resumen', () => {
    expect(lineTotal({ quantity: '2.000', unitCost: '15000.00', totalCost: null })).toBe(30000);
    expect(lineTotal({ quantity: '2', unitCost: '1', totalCost: '99.00' })).toBe(99);
    expect(bars([{ n: 5 }, { n: 10 }], () => 'x', (r) => r.n).map((b) => b.pct)).toEqual([50, 100]);
    expect(bars([{ n: 0 }], () => 'x', (r) => r.n)[0].pct).toBe(0);
  });
});
