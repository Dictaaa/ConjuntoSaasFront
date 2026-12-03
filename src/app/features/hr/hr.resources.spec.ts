import { notificationLink } from '../../core/notifications/notification.service';
import { FormSection, ResourceConfig } from '../../shared/crud/resource.models';
import { missingAffiliations } from './components/employee-profile-panel/employee-profile-panel.component';
import { PayrollItem, groupItems, isManual } from './components/payroll-entries-panel/payroll-entries-panel.component';
import {
  ATTENDANCE_RESOURCE,
  CONTRACTS_RESOURCE,
  EMPLOYEES_RESOURCE,
  EMPLOYEE_SHIFTS_RESOURCE,
  HR_TABS,
  LEAVES_RESOURCE,
  OVERTIME_RESOURCE,
  PAYROLL_RESOURCE,
  TASKS_RESOURCE,
  datesBetween,
  employeeName,
  payrollPeriodRange,
  periodLabel,
  selfPayload,
} from './hr.resources';
import { missingLabels, shareBars } from './pages/hr-dashboard/hr-dashboard.page';

const action = (res: ResourceConfig, key: string) => res.actions!.find((a) => a.key === key)!;
const visible = (res: ResourceConfig, key: string, row: any) => action(res, key).visible!(row);
const fields = (sections: FormSection[]) => sections.flatMap((s) => s.fields);
const field = (sections: FormSection[], key: string) => fields(sections).find((f) => f.key === key)!;

describe('Configuración de recursos humanos', () => {
  it('periodos de nómina con las reglas del backend', () => {
    expect(payrollPeriodRange({ periodType: 'monthly', year: 2026, month: '2' })).toEqual({ periodStart: '2026-02-01', periodEnd: '2026-02-28' });
    expect(payrollPeriodRange({ periodType: 'monthly', year: 2028, month: '2' })!.periodEnd).toBe('2028-02-29');
    expect(payrollPeriodRange({ periodType: 'biweekly', year: 2026, month: '12', half: '1' })).toEqual({ periodStart: '2026-12-01', periodEnd: '2026-12-15' });
    expect(payrollPeriodRange({ periodType: 'biweekly', year: 2026, month: '12', half: '2' })).toEqual({ periodStart: '2026-12-16', periodEnd: '2026-12-31' });
    expect(payrollPeriodRange({ periodType: 'weekly', weekStart: '2026-12-28' })).toEqual({ periodStart: '2026-12-28', periodEnd: '2027-01-03' });
    expect(payrollPeriodRange({ periodType: 'weekly' })).toBeNull();
  });

  it('crear un periodo envía solo lo que acepta el backend', () => {
    const body = PAYROLL_RESOURCE.toPayload!({ periodType: 'biweekly', year: 2026, month: '3', half: '2', weekStart: null, paymentDate: null, notes: '' }, 'create');
    expect(body).toEqual({ periodType: 'biweekly', periodStart: '2026-03-16', periodEnd: '2026-03-31' });
  });

  it('nombre del periodo y detalle adaptado de { period, entries, totals }', () => {
    expect(periodLabel({ periodType: 'monthly', periodStart: '2026-12-01', periodEnd: '2026-12-31' })).toBe('Diciembre 2026');
    expect(periodLabel({ periodType: 'biweekly', periodStart: '2026-12-16', periodEnd: '2026-12-31' })).toBe('2.ª quincena de diciembre 2026');
    const row = PAYROLL_RESOURCE.fromDetail!({ period: { id: 'p1', status: 'calculated' }, entries: [{ id: 'e1' }], totals: { netPay: 10 } });
    expect(row).toEqual({ id: 'p1', status: 'calculated', entries: [{ id: 'e1' }], totals: { netPay: 10 } } as any);
  });

  it('ciclo de la nómina: liquidar → aprobar → pagar (o reabrir)', () => {
    const p = PAYROLL_RESOURCE;
    expect(visible(p, 'calculate', { status: 'draft' })).toBeTrue();
    expect(visible(p, 'calculate', { status: 'approved' })).toBeFalse();
    expect(visible(p, 'approve', { status: 'calculated' })).toBeTrue();
    expect(visible(p, 'pay', { status: 'approved' })).toBeTrue();
    expect(visible(p, 'reopen', { status: 'paid' })).toBeFalse();
    expect(visible(p, 'expense', { status: 'paid' })).toBeTrue();
    expect((p.deletable as (r: any) => boolean)({ status: 'calculated' })).toBeFalse();
  });

  it('liquidación: ítems agrupados en el orden del desprendible y ajustes manuales', () => {
    const items = [
      { id: '1', itemType: 'deduction', conceptCode: 'SALUD', amount: '40000' },
      { id: '2', itemType: 'earning', conceptCode: 'SALARIO', amount: '1000000' },
      { id: '3', itemType: 'earning', conceptCode: 'MANUAL_1', amount: '50000' },
    ] as PayrollItem[];
    const g = groupItems(items);
    expect(g.map((x) => x.type)).toEqual(['earning', 'deduction']);
    expect(g[0].total).toBe(1050000);
    expect(items.filter(isManual).map((i) => i.id)).toEqual(['3']);
  });

  it('turnos en bloque: rango de fechas, sin domingos si se pide, máximo 62', () => {
    expect(datesBetween('2026-12-05', '2026-12-08')).toEqual(['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08']);
    expect(datesBetween('2026-12-05', '2026-12-08', { sundays: false })).toEqual(['2026-12-05', '2026-12-07', '2026-12-08']); // 6 de dic. 2026 es domingo
    expect(datesBetween('2026-01-01', '2026-12-31').length).toBe(62);
    expect(datesBetween('2026-12-08', '2026-12-05')).toEqual([]);
    const req = action(EMPLOYEE_SHIFTS_RESOURCE, 'bulk').request!(null, { employees: [{ employeeId: 'e1' }, { employeeId: 'e2' }], shiftId: 's1', from: '2026-12-07', to: '2026-12-08', sundays: true, postAccessPointId: null, postDescription: '' });
    expect(req.body).toEqual({ employeeIds: ['e1', 'e2'], shiftId: 's1', dates: ['2026-12-07', '2026-12-08'] });
  });

  it('quien registra para sí mismo no envía employeeId (el backend no acepta null)', () => {
    expect(selfPayload({ employeeId: null, leaveType: 'vacation' })).toEqual({ leaveType: 'vacation' });
    expect(selfPayload({ employeeId: 'e1' })).toEqual({ employeeId: 'e1' });
    expect(LEAVES_RESOURCE.toPayload!({ employeeId: '', hours: 2 }, 'create')).toEqual({ hours: 2 });
    expect(action(ATTENDANCE_RESOURCE, 'check-in').request!(null, { employeeId: null, source: 'manual' }).body).toEqual({ source: 'manual' });
    expect(field(OVERTIME_RESOURCE.form, 'employeeId').permission).toBe('employees.update');
  });

  it('contratos: terminación obligatoria en término fijo, sin auxilio con salario integral', () => {
    const end = field(CONTRACTS_RESOURCE.form, 'endDate');
    expect(end.requiredWhen!({ contractType: 'fixed_term' })).toBeTrue();
    expect(end.visibleWhen!({ contractType: 'indefinite' })).toBeFalse();
    expect(CONTRACTS_RESOURCE.toPayload!({ salaryType: 'integral', receivesTransportAllowance: true }, 'create')['receivesTransportAllowance']).toBeFalse();
    expect(fields(CONTRACTS_RESOURCE.editForm!).map((f) => f.key)).not.toContain('employeeId');
    expect(visible(CONTRACTS_RESOURCE, 'renew', { status: 'active', contractType: 'indefinite' })).toBeFalse();
    expect(visible(CONTRACTS_RESOURCE, 'renew', { status: 'active', contractType: 'fixed_term' })).toBeTrue();
    expect(CONTRACTS_RESOURCE.permissions!.view).toEqual(['payroll.view', 'employees.update']);
  });

  it('empleado: acciones según su estado; el contrato se crea a su nombre', () => {
    expect(visible(EMPLOYEES_RESOURCE, 'terminate', { employmentStatus: 'terminated' })).toBeFalse();
    expect(visible(EMPLOYEES_RESOURCE, 'compensate', { employmentStatus: 'active', hireDate: null })).toBeFalse();
    expect(action(EMPLOYEES_RESOURCE, 'contract').request!({ id: 'e1' }, { contractType: 'indefinite' }).body).toEqual({ contractType: 'indefinite', employeeId: 'e1' });
    expect(employeeName({ employee: { person: { fullName: 'Ana' } } })).toBe('Ana');
    expect(employeeName({ person: { fullName: 'Luis' } })).toBe('Luis');
  });

  it('asistencia y horas extra: detalle propio y decisión desde la lista', () => {
    expect(ATTENDANCE_RESOURCE.rowLink).toBeUndefined();
    expect(OVERTIME_RESOURCE.detail!.length).toBe(1);
    expect(fields(EMPLOYEES_RESOURCE.editForm!).map((f) => f.key)).toContain('epsName');
    expect(action(OVERTIME_RESOURCE, 'approve').inList).toBeTrue();
    expect(visible(LEAVES_RESOURCE, 'cancel', { status: 'approved' })).toBeTrue();
    expect(visible(LEAVES_RESOURCE, 'approve', { status: 'approved' })).toBeFalse();
  });

  it('tareas: el empleado avanza el estado; solo quien asigna cancela', () => {
    expect(action(TASKS_RESOURCE, 'complete').request!({ id: 't1' }, {}).body).toEqual({ status: 'completed' });
    expect(action(TASKS_RESOURCE, 'complete').permission).toBe('tasks.update');
    expect(action(TASKS_RESOURCE, 'cancel').permission).toBe('tasks.create');
    expect(visible(TASKS_RESOURCE, 'start', { status: 'completed' })).toBeFalse();
  });

  it('la pestaña de nómina depende del plan', () => {
    expect(HR_TABS.find((t) => t.label === 'Nómina')!.feature).toBe('payroll');
  });

  it('afiliaciones: solo se exigen a los empleados directos', () => {
    expect(missingAffiliations({ employmentOrigin: 'direct', epsName: 'Sura', pensionFund: null, arlName: 'Positiva', compensationFund: null })).toEqual(['Pensión', 'Caja de compensación']);
    expect(missingAffiliations({ employmentOrigin: 'outsourced' })).toEqual([]);
    expect(missingLabels({ no_eps: true, no_pension: false, no_arl: true, no_caja: false })).toBe('EPS, ARL');
  });

  it('resumen: barras proporcionales al mayor', () => {
    expect(shareBars([{ n: 2 }, { n: 4 }], () => 'x', (r) => r.n).map((b) => b.pct)).toEqual([50, 100]);
  });

  it('las notificaciones de permisos y tareas llevan a su pantalla', () => {
    expect(notificationLink({ entityType: 'leave_requests', entityId: 'l1' }, 'admin')).toBe('/admin/rrhh/permisos/l1');
    expect(notificationLink({ entityType: 'employee_tasks', entityId: 't1' }, 'admin')).toBe('/admin/rrhh/tareas/t1');
  });
});
