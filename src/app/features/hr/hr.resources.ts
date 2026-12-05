import { FieldDef, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import {
  BANK_ACCOUNT_TYPES,
  CHECK_SOURCES,
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  EMPLOYEE_TASK_STATUSES,
  EMPLOYMENT_ORIGINS,
  EMPLOYMENT_STATUSES,
  HISTORY_EVENT_TYPES,
  JOB_CATEGORIES,
  LEAVE_TYPES,
  MONTHS,
  NOVELTY_TYPES,
  OVERTIME_TYPES,
  PAYROLL_PAYMENT_METHODS,
  PAYROLL_PERIOD_TYPES,
  PAYROLL_STATUSES,
  REQUEST_STATUSES,
  SALARY_TYPES,
  SHIFT_STATUSES,
  ATTENDANCE_STATUSES,
  TASK_PRIORITIES,
} from '../../shared/catalogs/labels';
import {
  ACCESS_POINTS_SOURCE,
  ALL_EMPLOYEES_SOURCE,
  EMPLOYEES_SOURCE,
  JOB_POSITIONS_SOURCE,
  PERSONS_SOURCE,
  PROVIDERS_SOURCE,
  WORK_SHIFTS_SOURCE,
} from '../../shared/catalogs/relations';
import { formatMoney, formatNumber } from '../../shared/format/format';
import { EmployeeProfilePanelComponent } from './components/employee-profile-panel/employee-profile-panel.component';
import { PayrollEntriesPanelComponent } from './components/payroll-entries-panel/payroll-entries-panel.component';

import { BASE } from './hr.constants';

export { BASE };
/** RR. HH.: aprueba, corrige y registra a nombre de otros (el backend lo llama isHr). */
const HR = 'employees.update';

export const HR_TABS: ResourceTab[] = [
  { label: 'Resumen', link: BASE, permission: [HR, 'payroll.view'], exact: true },
  { label: 'Empleados', link: `${BASE}/empleados`, permission: 'employees.view' },
  { label: 'Contratos', link: `${BASE}/contratos`, permission: ['payroll.view', HR] },
  { label: 'Turnos', link: `${BASE}/turnos`, permission: 'shifts.view' },
  { label: 'Asistencia', link: `${BASE}/asistencia`, permission: 'attendance.view' },
  { label: 'Permisos y licencias', link: `${BASE}/permisos`, permission: 'attendance.view' },
  { label: 'Horas extra', link: `${BASE}/horas-extra`, permission: 'attendance.view' },
  { label: 'Novedades', link: `${BASE}/novedades`, permission: 'employees.view' },
  { label: 'Tareas', link: `${BASE}/tareas`, permission: 'tasks.view' },
  { label: 'Nómina', link: `${BASE}/nomina`, permission: 'payroll.view', feature: 'payroll' },
  { label: 'Cargos', link: `${BASE}/cargos`, permission: 'employees.view' },
  { label: 'Horarios', link: `${BASE}/horarios`, permission: 'shifts.view' },
];

// ---------- helpers (puros, probados en hr.resources.spec.ts) ----------

const pad = (n: number) => String(n).padStart(2, '0');
/** Fecha local YYYY-MM-DD. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
const lastDayOf = (year: number, month: number) => new Date(year, month, 0).getDate();

/** Nombre del empleado desde cualquier registro que lo incluya. */
export const employeeName = (r: any): string => r?.employee?.person?.fullName ?? r?.person?.fullName ?? r?.employee?.employeeCode ?? '—';

/**
 * Fechas del periodo de nómina según las reglas del backend: mensual (1 al último día), quincenal (1–15 o 16–fin)
 * o semanal (7 días desde el lunes elegido).
 */
export function payrollPeriodRange(v: Record<string, any>): { periodStart: string; periodEnd: string } | null {
  const year = Number(v['year']), month = Number(v['month']);
  if (v['periodType'] === 'weekly') return v['weekStart'] ? { periodStart: v['weekStart'], periodEnd: addDays(v['weekStart'], 6) } : null;
  if (!year || !month) return null;
  const ym = `${year}-${pad(month)}`, last = lastDayOf(year, month);
  if (v['periodType'] === 'biweekly') return String(v['half']) === '2' ? { periodStart: `${ym}-16`, periodEnd: `${ym}-${last}` } : { periodStart: `${ym}-01`, periodEnd: `${ym}-15` };
  return { periodStart: `${ym}-01`, periodEnd: `${ym}-${pad(last)}` };
}

/** "Diciembre 2026", "1.ª quincena de diciembre 2026" o "Semana del 2026-12-07". */
export function periodLabel(p: { periodType?: string; periodStart?: string; periodEnd?: string }): string {
  if (!p?.periodStart) return '—';
  const [y, m, d] = p.periodStart.split('-');
  const month = `${(MONTHS[String(Number(m))] ?? m).toLowerCase()} ${y}`;
  if (p.periodType === 'weekly') return `Semana del ${p.periodStart} al ${p.periodEnd}`;
  if (p.periodType === 'biweekly') return `${d === '01' ? '1.ª' : '2.ª'} quincena de ${month}`;
  return month.charAt(0).toUpperCase() + month.slice(1);
}

/** Fechas de un rango (para programar turnos en bloque); sin domingos si se pide. Máximo 62 (límite del backend). */
export function datesBetween(from: string, to: string, opts: { sundays?: boolean } = {}): string[] {
  const out: string[] = [];
  if (!from || !to || to < from) return out;
  for (let d = from; d <= to && out.length < 62; d = addDays(d, 1)) {
    if (opts.sundays === false && new Date(`${d}T12:00:00`).getDay() === 0) continue;
    out.push(d);
  }
  return out;
}

/** Quien registra para sí mismo deja vacío el empleado: el backend lo toma de su usuario (no acepta null). */
export function selfPayload(body: Record<string, unknown>): Record<string, unknown> {
  const out = { ...body };
  if (!out['employeeId']) delete out['employeeId'];
  return out;
}

const hhmm = (t: unknown) => (t ? String(t).slice(0, 5) : '—');
const shiftLabel = (s: any) => (s ? `${s.code} · ${hhmm(s.startTime)}–${hhmm(s.endTime)}` : '—');
const hours = (minutes: unknown) => (minutes == null ? '—' : `${formatNumber(Number(minutes) / 60, 1)} h`);

// ---------- campos compartidos ----------

/** Empleado: RR. HH. registra a nombre de otro; el empleado, para sí mismo (campo oculto sin permiso). */
const forEmployeeField: FieldDef = {
  key: 'employeeId',
  label: 'Empleado',
  type: 'relation',
  relation: EMPLOYEES_SOURCE,
  permission: HR,
  hint: 'Vacío = para ti',
};

const leaveFields = (withEmployee: boolean): FieldDef[] => [
  ...(withEmployee ? [forEmployeeField] : []),
  { key: 'leaveType', label: 'Tipo', type: 'select', options: optionsOf(LEAVE_TYPES), required: true, default: 'vacation' },
  { key: 'startDate', label: 'Desde', type: 'date', required: true },
  { key: 'endDate', label: 'Hasta', type: 'date', required: true, hint: 'Vacaciones, luto y permisos se cuentan en días hábiles' },
  { key: 'reason', label: 'Motivo', type: 'textarea', maxLength: 1000, full: true },
  { key: 'approve', label: 'Aprobar de una vez', type: 'boolean', default: false, permission: HR, full: true },
];

const overtimeFields = (withEmployee: boolean): FieldDef[] => [
  ...(withEmployee ? [forEmployeeField] : []),
  { key: 'workDate', label: 'Fecha', type: 'date', required: true },
  { key: 'overtimeType', label: 'Tipo', type: 'select', options: optionsOf(OVERTIME_TYPES), required: true, default: 'day_overtime', full: true },
  { key: 'hours', label: 'Horas', type: 'decimal', required: true, min: 0.25, max: 12, step: 0.25, suffix: 'h' },
  { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 1000, full: true },
  { key: 'approve', label: 'Aprobar de una vez', type: 'boolean', default: false, permission: HR, full: true },
];

const noveltyFields = (withEmployee: boolean): FieldDef[] => [
  ...(withEmployee ? [{ key: 'employeeId', label: 'Empleado', type: 'relation' as const, relation: EMPLOYEES_SOURCE, required: true, createOnly: true }] : []),
  { key: 'noveltyType', label: 'Tipo', type: 'select', options: optionsOf(NOVELTY_TYPES), required: true },
  { key: 'noveltyDate', label: 'Fecha', type: 'date', required: true },
  { key: 'description', label: 'Descripción', type: 'textarea', required: true, minLength: 3, maxLength: 2000, full: true },
  { key: 'affectsPayroll', label: 'Afecta la nómina', type: 'boolean', default: false, hint: 'Es informativa: agrega el valor como ajuste manual en la liquidación', full: true },
  { key: 'amount', label: 'Valor', type: 'decimal', min: 0, visibleWhen: (v) => !!v['affectsPayroll'] },
];

const taskFields = (withEmployee: boolean): FieldDef[] => [
  ...(withEmployee ? [{ key: 'employeeId', label: 'Empleado', type: 'relation' as const, relation: EMPLOYEES_SOURCE, required: true, createOnly: true }] : []),
  { key: 'title', label: 'Tarea', type: 'text', required: true, minLength: 3, maxLength: 200, full: true, placeholder: 'Ej. Ronda nocturna por parqueaderos' },
  { key: 'description', label: 'Detalle', type: 'textarea', maxLength: 4000, full: true },
  { key: 'locationDescription', label: 'Lugar', type: 'text', maxLength: 255 },
  { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(TASK_PRIORITIES), default: 'medium' },
  { key: 'dueAt', label: 'Para cuándo', type: 'datetime' },
];

/** Contrato: sin empleado cuando se crea desde la ficha del empleado. */
const contractFields = (opts: { employee: boolean; status: boolean }): FormSection[] => [
  {
    title: 'Contrato',
    fields: [
      ...(opts.employee ? [{ key: 'employeeId', label: 'Empleado', type: 'relation' as const, relation: EMPLOYEES_SOURCE, required: true, createOnly: true }] : []),
      { key: 'contractType', label: 'Tipo de contrato', type: 'select', options: optionsOf(CONTRACT_TYPES), required: true, default: 'indefinite' },
      { key: 'positionId', label: 'Cargo', type: 'relation', relation: JOB_POSITIONS_SOURCE, hint: 'Vacío = el cargo actual del empleado' },
      { key: 'startDate', label: 'Inicio', type: 'date', required: true },
      {
        key: 'endDate',
        label: 'Terminación',
        type: 'date',
        requiredWhen: (v) => v['contractType'] === 'fixed_term',
        visibleWhen: (v) => v['contractType'] !== 'indefinite',
      },
      { key: 'trialPeriodEnd', label: 'Fin del periodo de prueba', help: 'Hasta cuándo va el periodo de prueba. Por ley no puede pasar de 2 meses; en contratos a término fijo de menos de un año, no puede pasar de la quinta parte del contrato.', type: 'date', hint: 'Máximo 2 meses (en término fijo, la quinta parte del término)' },
      { key: 'signedAt', label: 'Firmado el', type: 'date' },
      ...(opts.status
        ? [{ key: 'status', label: 'Estado', type: 'select' as const, options: [{ value: 'active', label: 'Vigente' }, { value: 'draft', label: 'Borrador (sin firmar)' }], default: 'active' }]
        : []),
    ],
  },
  {
    title: 'Salario y jornada',
    fields: [
      { key: 'baseSalary', label: 'Salario básico mensual', type: 'decimal', required: true, min: 0, hint: 'En un contrato vigente se cambia con "Cambio de salario" (queda en el historial)' },
      { key: 'salaryType', label: 'Tipo de salario', help: 'Ordinario: el salario normal, con prestaciones aparte. Integral: solo para salarios de al menos 13 salarios mínimos; ya incluye las prestaciones, así que no se pagan aparte prima ni cesantías.', type: 'select', options: optionsOf(SALARY_TYPES), default: 'ordinary' },
      { key: 'receivesTransportAllowance', label: 'Recibe auxilio de transporte', help: 'En Colombia lo reciben los trabajadores que ganan hasta 2 salarios mínimos.', type: 'boolean', default: true, visibleWhen: (v) => v['salaryType'] !== 'integral' },
      { key: 'weeklyHours', label: 'Horas semanales', help: 'Desde julio de 2026 la jornada máxima legal es de 42 horas semanales (Ley 2101 de 2021).', type: 'decimal', min: 1, max: 60, default: 42, suffix: 'h' },
      { key: 'arlRiskClass', label: 'Clase de riesgo ARL', help: 'Nivel de riesgo del trabajo (1 = mínimo, 5 = máximo); define cuánto se paga a la ARL. El trabajo de oficina es clase 1. Confirma la clase de cada cargo con la ARL.', type: 'select', options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `Clase ${n}` })), default: '1' },
    ],
  },
];

/** Seguridad social y pago (el resumen avisa cuando faltan en un empleado directo). */
const socialSecuritySection: FormSection = {
  title: 'Seguridad social y pago',
  description: 'Obligatoria para los empleados directos; la de los tercerizados la tiene su empresa.',
  fields: [
    { key: 'epsName', label: 'EPS', type: 'text', maxLength: 100 },
    { key: 'pensionFund', label: 'Fondo de pensión', type: 'text', maxLength: 100 },
    { key: 'arlName', label: 'ARL', type: 'text', maxLength: 100 },
    { key: 'compensationFund', label: 'Caja de compensación', help: 'Caja de compensación familiar (Compensar, Comfama, Cafam…) a la que se aporta el 4 % de la nómina.', type: 'text', maxLength: 100 },
    { key: 'severanceFund', label: 'Fondo de cesantías', help: 'Entidad donde se consignan cada año las cesantías del trabajador (antes del 14 de febrero).', type: 'text', maxLength: 100 },
    { key: 'bankName', label: 'Banco', type: 'text', maxLength: 100 },
    { key: 'bankAccountType', label: 'Tipo de cuenta', type: 'select', options: optionsOf(BANK_ACCOUNT_TYPES) },
    { key: 'bankAccountNumber', label: 'Número de cuenta', type: 'text', maxLength: 40 },
  ],
};

// ---------- empleados ----------

export const EMPLOYEES_RESOURCE: ResourceConfig = {
  endpoint: '/employees',
  permission: 'employees',
  labels: { singular: 'empleado', plural: 'Empleados', withArticle: 'el empleado', create: 'Nuevo empleado' },
  icon: 'engineering',
  basePath: `${BASE}/empleados`,
  tabs: HR_TABS,
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Registra al personal del conjunto: vigilancia, aseo, mantenimiento y administración.',
  exportName: 'empleados',
  columns: [
    { key: 'employeeCode', header: 'Código', sortable: true, width: '7rem' },
    { key: 'person.fullName', header: 'Nombre', primary: true },
    { key: 'position.name', header: 'Cargo', hideOnMobile: true },
    { key: 'employmentOrigin', header: 'Vinculación', labels: { direct: 'Directa', outsourced: 'Tercerizada' }, hideOnMobile: true },
    { key: 'hireDate', header: 'Ingreso', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'employmentStatus', header: 'Estado', type: 'status', statusDomain: 'employee' },
  ],
  filters: [
    { key: 'employmentStatus', label: 'Estado', type: 'select', options: optionsOf(EMPLOYMENT_STATUSES), default: 'active' },
    { key: 'employmentOrigin', label: 'Vinculación', type: 'select', options: optionsOf(EMPLOYMENT_ORIGINS) },
    { key: 'positionId', label: 'Cargo', type: 'relation', relation: JOB_POSITIONS_SOURCE },
  ],
  form: [
    {
      title: 'Empleado',
      fields: [
        { key: 'personId', label: 'Persona', type: 'relation', relation: PERSONS_SOURCE, required: true, createOnly: true, hint: 'Regístrala antes en Personas' },
        { key: 'employeeCode', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. VIG-001' },
        { key: 'positionId', label: 'Cargo', type: 'relation', relation: JOB_POSITIONS_SOURCE },
        { key: 'supervisorEmployeeId', label: 'Jefe inmediato', type: 'relation', relation: EMPLOYEES_SOURCE },
        { key: 'employmentOrigin', label: 'Vinculación', help: 'Directa: el conjunto contrata a la persona y le paga la nómina. Tercerizada: trabaja por medio de una empresa contratista (por ejemplo, la de vigilancia), que es quien le paga.', type: 'select', options: optionsOf(EMPLOYMENT_ORIGINS), default: 'direct' },
        {
          key: 'providerId',
          label: 'Empresa contratista',
          type: 'relation',
          relation: PROVIDERS_SOURCE,
          visibleWhen: (v) => v['employmentOrigin'] === 'outsourced',
          requiredWhen: (v) => v['employmentOrigin'] === 'outsourced',
        },
        { key: 'hireDate', label: 'Fecha de ingreso', type: 'date', hint: 'Si la dejas vacía, se toma del primer contrato' },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
      ],
    },    socialSecuritySection,
  ],
  editForm: [
    {
      title: 'Empleado',
      fields: [
        { key: 'employeeCode', label: 'Código', type: 'text', required: true, maxLength: 30 },
        { key: 'positionId', label: 'Cargo', type: 'relation', relation: JOB_POSITIONS_SOURCE },
        { key: 'supervisorEmployeeId', label: 'Jefe inmediato', type: 'relation', relation: EMPLOYEES_SOURCE },
        { key: 'employmentOrigin', label: 'Vinculación', help: 'Directa: el conjunto contrata a la persona y le paga la nómina. Tercerizada: trabaja por medio de una empresa contratista (por ejemplo, la de vigilancia), que es quien le paga.', type: 'select', options: optionsOf(EMPLOYMENT_ORIGINS) },
        {
          key: 'providerId',
          label: 'Empresa contratista',
          type: 'relation',
          relation: PROVIDERS_SOURCE,
          visibleWhen: (v) => v['employmentOrigin'] === 'outsourced',
          requiredWhen: (v) => v['employmentOrigin'] === 'outsourced',
        },
        {
          key: 'employmentStatus',
          label: 'Estado',
          type: 'select',
          options: optionsOf(EMPLOYMENT_STATUSES).filter((o) => o.value !== 'terminated'),
          hint: 'El retiro se registra con "Retirar" (cierra el contrato y cancela turnos)',
        },
        { key: 'hireDate', label: 'Fecha de ingreso', type: 'date' },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
      ],
    },    socialSecuritySection,
  ],
  editable: (r) => r.employmentStatus !== 'terminated',
  deletable: false,
  title: (r) => r.person?.fullName ?? r.employeeCode,
  subtitle: (r) => [r.employeeCode, r.position?.name].filter(Boolean).join(' · '),
  status: (r) => r.employmentStatus,
  statusDomain: 'employee',
  detail: [
    {
      title: 'Vinculación',
      fields: [
        { key: 'employeeCode', header: 'Código' },
        { key: 'position.name', header: 'Cargo' },
        { key: 'employmentOrigin', header: 'Vinculación', labels: EMPLOYMENT_ORIGINS },
        { key: 'hireDate', header: 'Ingreso', type: 'date' },
        { key: 'terminationDate', header: 'Retiro', type: 'date' },
        { key: 'terminationReason', header: 'Motivo del retiro' },
      ],
    },
    {
      title: 'Contacto',
      fields: [
        { key: 'person.documentNumber', header: 'Documento' },
        { key: 'person.mobile', header: 'Celular' },
        { key: 'person.email', header: 'Correo' },
        { key: 'bankName', header: 'Banco', value: (r: any) => (r.bankName ? `${r.bankName} · ${BANK_ACCOUNT_TYPES[r.bankAccountType] ?? ''} ${r.bankAccountNumber ?? ''}`.trim() : null) },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  detailPanels: [{ component: EmployeeProfilePanelComponent, permission: [HR, 'payroll.view'] }],
  actions: [
    {
      key: 'contract',
      label: 'Nuevo contrato',
      icon: 'history_edu',
      scope: 'row',
      tone: 'primary',
      permission: 'employees.create',
      visible: (r) => r.employmentStatus !== 'terminated',
      formTitle: 'Nuevo contrato',
      submitLabel: 'Crear contrato',
      form: contractFields({ employee: false, status: true }),
      request: (r, body) => ({ method: 'post', path: '/employment-contracts', body: { ...body, employeeId: r.id } }),
      successMessage: () => 'Contrato registrado',
    },
    {
      key: 'leave',
      label: 'Permiso o licencia',
      icon: 'event_busy',
      scope: 'row',
      permission: HR,
      visible: (r) => r.employmentStatus !== 'terminated',
      formTitle: 'Registrar permiso o licencia',
      submitLabel: 'Registrar',
      form: [{ title: 'Solicitud', fields: leaveFields(false) }],
      request: (r, body) => ({ method: 'post', path: '/leave-requests', body: { ...body, employeeId: r.id } }),
      successMessage: (res) => (res?.status === 'approved' ? 'Licencia aprobada: se cancelaron sus turnos de esos días' : 'Solicitud registrada'),
    },
    {
      key: 'overtime',
      label: 'Horas extra',
      icon: 'more_time',
      scope: 'row',
      permission: HR,
      visible: (r) => r.employmentStatus !== 'terminated',
      formTitle: 'Registrar horas extra',
      submitLabel: 'Registrar',
      form: [{ title: 'Horas extra', fields: overtimeFields(false) }],
      request: (r, body) => ({ method: 'post', path: '/overtime', body: { ...body, employeeId: r.id } }),
      successMessage: () => 'Horas extra registradas',
    },
    {
      key: 'novelty',
      label: 'Novedad',
      icon: 'report',
      scope: 'row',
      permission: 'employees.create',
      formTitle: 'Registrar novedad',
      submitLabel: 'Registrar',
      form: [{ title: 'Novedad', fields: noveltyFields(false) }],
      request: (r, body) => ({ method: 'post', path: '/employee-novelties', body: { ...body, employeeId: r.id } }),
      successMessage: () => 'Novedad registrada',
    },
    {
      key: 'task',
      label: 'Asignar tarea',
      icon: 'task_alt',
      scope: 'row',
      permission: 'tasks.create',
      visible: (r) => r.employmentStatus === 'active',
      formTitle: 'Asignar tarea',
      submitLabel: 'Asignar',
      form: [{ title: 'Tarea', fields: taskFields(false) }],
      request: (r, body) => ({ method: 'post', path: '/employee-tasks', body: { ...body, employeeId: r.id } }),
      successMessage: () => 'Tarea asignada: el empleado recibe el aviso',
    },
    {
      key: 'history',
      label: 'Anotar en el historial',
      icon: 'history',
      scope: 'row',
      permission: HR,
      formTitle: 'Anotar en el historial laboral',
      submitLabel: 'Guardar',
      form: [
        {
          title: 'Evento',
          fields: [
            { key: 'eventType', label: 'Tipo', type: 'select', options: optionsOf(HISTORY_EVENT_TYPES), required: true, default: 'other' },
            { key: 'eventDate', label: 'Fecha', type: 'date', required: true },
            { key: 'description', label: 'Descripción', type: 'textarea', required: true, minLength: 3, maxLength: 1000, full: true },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employees/${r.id}/history`, body }),
      successMessage: () => 'Evento anotado',
    },
    {
      key: 'compensate',
      label: 'Compensar vacaciones',
      icon: 'payments',
      scope: 'row',
      permission: HR,
      visible: (r) => !!r.hireDate && r.employmentStatus !== 'terminated',
      formTitle: 'Compensar vacaciones en dinero',
      submitLabel: 'Compensar',
      form: [
        {
          title: 'Días',
          description: 'Hasta la mitad de las vacaciones de cada periodo (7,5 días), sobre días ya causados.',
          fields: [{ key: 'days', label: 'Días a compensar', type: 'decimal', required: true, min: 0.5, max: 15, step: 0.5 }],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employees/${r.id}/vacations/compensate`, body }),
      result: (res) => ({ title: 'Vacaciones compensadas', lines: [`Quedan ${formatNumber(res?.totalAvailable)} días disponibles.`] }),
    },
    {
      key: 'terminate',
      label: 'Retirar',
      icon: 'person_off',
      scope: 'row',
      tone: 'danger',
      permission: HR,
      visible: (r) => r.employmentStatus !== 'terminated',
      formTitle: 'Retirar empleado',
      submitLabel: 'Retirar',
      form: [
        {
          title: 'Retiro',
          description: 'Cierra el contrato vigente, marca al empleado como retirado y cancela sus turnos posteriores.',
          fields: [
            { key: 'terminationDate', label: 'Fecha de retiro', type: 'date', required: true },
            { key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 1000, full: true },
            { key: 'withJustCause', label: 'Con justa causa', help: 'Si el retiro es por una de las causas del Código Sustantivo del Trabajo (art. 62), no se paga indemnización. Si es sin justa causa, sí.', type: 'boolean', default: false, full: true },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employees/${r.id}/terminate`, body }),
      result: (res) => ({
        title: 'Empleado retirado',
        lines: [res?.contract ? 'Se cerró el contrato vigente.' : 'No tenía contrato vigente.', `Turnos cancelados: ${res?.cancelledShifts ?? 0}`],
        warnings: res?.note ? [res.note] : [],
      }),
    },
  ],
};

// ---------- contratos ----------

export const CONTRACTS_RESOURCE: ResourceConfig = {
  endpoint: '/employment-contracts',
  permission: 'employees',
  // Incluyen salarios: los ve nómina o RR. HH.
  permissions: { view: ['payroll.view', HR], create: 'employees.create', update: HR },
  labels: { singular: 'contrato', plural: 'Contratos laborales', withArticle: 'el contrato', create: 'Nuevo contrato' },
  icon: 'history_edu',
  basePath: `${BASE}/contratos`,
  tabs: HR_TABS,
  searchable: false,
  exportName: 'contratos',
  columns: [
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'contractType', header: 'Tipo', labels: CONTRACT_TYPES },
    { key: 'startDate', header: 'Inicio', type: 'date', sortable: true },
    { key: 'endDate', header: 'Terminación', type: 'date', sortable: true },
    { key: 'baseSalary', header: 'Salario', type: 'money', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'contract' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(CONTRACT_STATUSES), default: 'active' },
    { key: 'contractType', label: 'Tipo', type: 'select', options: optionsOf(CONTRACT_TYPES) },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE },
  ],
  form: contractFields({ employee: true, status: true }),
  editForm: contractFields({ employee: false, status: false }),
  toForm: (r) => ({ ...r, arlRiskClass: r.arlRiskClass != null ? String(r.arlRiskClass) : '1' }),
  toPayload: (b) => (b['salaryType'] === 'integral' ? { ...b, receivesTransportAllowance: false } : b),
  editable: (r) => r.status === 'draft' || r.status === 'active',
  deletable: false,
  title: (r) => `Contrato de ${employeeName(r)}`,
  subtitle: (r) => CONTRACT_TYPES[r.contractType] ?? r.contractType,
  status: (r) => r.status,
  statusDomain: 'contract',
  detail: [
    {
      title: 'Condiciones',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'contractType', header: 'Tipo', labels: CONTRACT_TYPES },
        { key: 'salaryType', header: 'Salario', labels: SALARY_TYPES },
        { key: 'baseSalary', header: 'Salario básico', type: 'money' },
        { key: 'receivesTransportAllowance', header: 'Auxilio de transporte', type: 'boolean' },
        { key: 'weeklyHours', header: 'Horas semanales', type: 'number' },
        { key: 'arlRiskClass', header: 'Riesgo ARL', type: 'number' },
      ],
    },
    {
      title: 'Fechas',
      fields: [
        { key: 'startDate', header: 'Inicio', type: 'date' },
        { key: 'endDate', header: 'Terminación', type: 'date' },
        { key: 'trialPeriodEnd', header: 'Fin del periodo de prueba', type: 'date' },
        { key: 'signedAt', header: 'Firmado', type: 'date' },
        { key: 'terminatedAt', header: 'Terminado el', type: 'date' },
        { key: 'terminationReason', header: 'Motivo de terminación' },
      ],
    },
  ],
  actions: [
    {
      key: 'activate',
      label: 'Activar',
      icon: 'check_circle',
      scope: 'row',
      tone: 'primary',
      permission: HR,
      visible: (r) => r.status === 'draft',
      confirm: () => ({ title: '¿Activar el contrato?', message: 'Queda como el contrato vigente del empleado.', confirmLabel: 'Activar' }),
      request: (r) => ({ method: 'post', path: `/employment-contracts/${r.id}/activate` }),
      successMessage: () => 'Contrato vigente',
    },
    {
      key: 'salary',
      label: 'Cambio de salario',
      icon: 'trending_up',
      scope: 'row',
      permission: HR,
      visible: (r) => r.status === 'active',
      formTitle: 'Cambio de salario',
      submitLabel: 'Aplicar',
      initial: (r) => ({ newSalary: Number(r.baseSalary), effectiveDate: isoDate(new Date()) }),
      form: [
        {
          title: 'Nuevo salario',
          description: 'Aplica desde la fecha indicada (hoy o antes) y queda en el historial con el valor anterior.',
          fields: [
            { key: 'newSalary', label: 'Nuevo salario', type: 'decimal', required: true, min: 1 },
            { key: 'effectiveDate', label: 'Desde', type: 'date', required: true },
            { key: 'reason', label: 'Motivo', type: 'text', required: true, minLength: 3, maxLength: 500, full: true, placeholder: 'Ej. Incremento anual' },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employment-contracts/${r.id}/salary-change`, body }),
      successMessage: () => 'Salario actualizado',
    },
    {
      key: 'renew',
      label: 'Renovar',
      icon: 'autorenew',
      scope: 'row',
      permission: HR,
      visible: (r) => r.status === 'active' && r.contractType === 'fixed_term',
      formTitle: 'Renovar contrato',
      submitLabel: 'Renovar',
      form: [
        {
          title: 'Prórroga',
          description: 'Nace un contrato nuevo desde el día siguiente al vencimiento. Tras tres prórrogas, la siguiente no puede ser menor a un año.',
          fields: [
            { key: 'contractType', label: 'Tipo', type: 'select', options: [{ value: 'fixed_term', label: 'Término fijo' }, { value: 'indefinite', label: 'Pasar a término indefinido' }], default: 'fixed_term' },
            { key: 'newEndDate', label: 'Nueva terminación', type: 'date', hint: 'Vacía = el mismo plazo del contrato actual', visibleWhen: (v) => v['contractType'] !== 'indefinite' },
            { key: 'newSalary', label: 'Nuevo salario', type: 'decimal', min: 0, hint: 'Vacío = el mismo' },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employment-contracts/${r.id}/renew`, body: Object.fromEntries(Object.entries(body).filter(([, v]) => v !== null && v !== '')) }),
      successMessage: () => 'Contrato renovado',
    },
  ],
};

// ---------- horarios (plantillas de turno) ----------

export const WORK_SHIFTS_RESOURCE: ResourceConfig = {
  endpoint: '/work-shifts',
  permission: 'shifts',
  labels: { singular: 'horario', plural: 'Horarios de turno', withArticle: 'el horario', create: 'Nuevo horario' },
  icon: 'schedule',
  basePath: `${BASE}/horarios`,
  tabs: HR_TABS,
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Define los horarios (ej. diurno 06:00–18:00, nocturno 18:00–06:00) para programar los turnos.',
  columns: [
    { key: 'code', header: 'Código', sortable: true, width: '6rem' },
    { key: 'name', header: 'Nombre', primary: true },
    { key: 'startTime', header: 'Horario', value: (r: any) => `${hhmm(r.startTime)} – ${hhmm(r.endTime)}` },
    { key: 'breakMinutes', header: 'Descanso', type: 'number', suffix: ' min', hideOnMobile: true },
    { key: 'isNight', header: 'Nocturno', type: 'boolean', hideOnMobile: true },
    { key: 'isActive', header: 'Activo', type: 'boolean' },
  ],
  form: [
    {
      title: 'Horario',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 20, placeholder: 'Ej. D12' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 100, placeholder: 'Ej. Diurno 12 horas' },
        { key: 'startTime', label: 'Entrada', type: 'time', required: true },
        { key: 'endTime', label: 'Salida', type: 'time', required: true, hint: 'Si es menor que la entrada, el turno termina al día siguiente' },
        { key: 'breakMinutes', label: 'Descanso', type: 'number', min: 0, max: 240, default: 0, suffix: 'min' },
        { key: 'isNight', label: 'Turno nocturno', help: 'Las horas nocturnas se pagan con un recargo del 35 % sobre el valor de la hora ordinaria.', type: 'boolean', default: false },
        { key: 'isActive', label: 'Activo', type: 'boolean', default: true },
      ],
    },
  ],
  title: (r) => `${r.code} · ${r.name}`,
  subtitle: (r) => `${hhmm(r.startTime)} – ${hhmm(r.endTime)}`,
  detail: [
    {
      title: 'Horario',
      fields: [
        { key: 'startTime', header: 'Entrada', value: (r: any) => hhmm(r.startTime) },
        { key: 'endTime', header: 'Salida', value: (r: any) => hhmm(r.endTime) },
        { key: 'breakMinutes', header: 'Descanso (min)', type: 'number' },
        { key: 'isNight', header: 'Nocturno', type: 'boolean' },
        { key: 'isActive', header: 'Activo', type: 'boolean' },
      ],
    },
  ],
};

// ---------- turnos programados ----------

export const EMPLOYEE_SHIFTS_RESOURCE: ResourceConfig = {
  endpoint: '/employee-shifts',
  permission: 'shifts',
  labels: { singular: 'turno', plural: 'Turnos', withArticle: 'el turno', create: 'Programar turno' },
  icon: 'calendar_month',
  basePath: `${BASE}/turnos`,
  tabs: HR_TABS,
  searchable: false,
  emptyMessage: 'Programa turnos uno a uno o en bloque ("Programar varios").',
  exportName: 'turnos',
  columns: [
    { key: 'workDate', header: 'Fecha', type: 'date', sortable: true },
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'shift', header: 'Turno', value: (r: any) => shiftLabel(r.shift) },
    { key: 'post', header: 'Puesto', value: (r: any) => r.postAccessPoint?.name ?? r.postDescription ?? '—', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'shift' },
  ],
  filters: [
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE },
    { key: 'shiftId', label: 'Horario', type: 'relation', relation: WORK_SHIFTS_SOURCE },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(SHIFT_STATUSES) },
  ],
  defaultSort: { field: 'workDate', direction: 'desc' },
  form: [
    {
      title: 'Turno',
      description: 'No se programa si se cruza con otro turno del empleado o con una licencia aprobada.',
      fields: [
        { key: 'employeeId', label: 'Empleado', type: 'relation', relation: EMPLOYEES_SOURCE, required: true },
        { key: 'shiftId', label: 'Horario', type: 'relation', relation: WORK_SHIFTS_SOURCE, required: true },
        { key: 'workDate', label: 'Fecha', type: 'date', required: true },
        { key: 'postAccessPointId', label: 'Puesto (portería)', type: 'relation', relation: ACCESS_POINTS_SOURCE },
        { key: 'postDescription', label: 'Otro puesto', type: 'text', maxLength: 150, placeholder: 'Ej. Ronda torre 3' },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
  ],
  editForm: [
    {
      title: 'Turno',
      fields: [
        { key: 'postAccessPointId', label: 'Puesto (portería)', type: 'relation', relation: ACCESS_POINTS_SOURCE },
        { key: 'postDescription', label: 'Otro puesto', type: 'text', maxLength: 150 },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
  ],
  editable: (r) => r.status === 'scheduled',
  deletable: (r) => r.status === 'scheduled',
  title: (r) => `${employeeName(r)} · ${r.workDate}`,
  subtitle: (r) => shiftLabel(r.shift),
  status: (r) => r.status,
  statusDomain: 'shift',
  detail: [
    {
      title: 'Turno',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'workDate', header: 'Fecha', type: 'date' },
        { key: 'shift', header: 'Horario', value: (r: any) => shiftLabel(r.shift) },
        { key: 'post', header: 'Puesto', value: (r: any) => r.postAccessPoint?.name ?? r.postDescription },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  actions: [
    {
      key: 'bulk',
      label: 'Programar varios',
      icon: 'date_range',
      scope: 'list',
      tone: 'primary',
      permission: 'shifts.create',
      formTitle: 'Programar turnos en bloque',
      submitLabel: 'Programar',
      form: [
        {
          title: 'Turnos',
          description: 'Un turno por empleado y por día del rango (máximo 62 días). Lo que se cruce se omite y se informa.',
          fields: [
            {
              key: 'employees',
              label: 'Empleados',
              type: 'array',
              full: true,
              minItems: 1,
              maxItems: 100,
              addLabel: 'Agregar empleado',
              itemFields: [{ key: 'employeeId', label: 'Empleado', type: 'relation', relation: EMPLOYEES_SOURCE, required: true }],
            },
            { key: 'shiftId', label: 'Horario', type: 'relation', relation: WORK_SHIFTS_SOURCE, required: true },
            { key: 'from', label: 'Desde', type: 'date', required: true },
            { key: 'to', label: 'Hasta', type: 'date', required: true },
            { key: 'sundays', label: 'Incluir domingos', type: 'boolean', default: true },
            { key: 'postAccessPointId', label: 'Puesto (portería)', type: 'relation', relation: ACCESS_POINTS_SOURCE },
            { key: 'postDescription', label: 'Otro puesto', type: 'text', maxLength: 150 },
          ],
        },
      ],
      request: (_r, b) => ({
        method: 'post',
        path: '/employee-shifts/bulk',
        body: {
          employeeIds: ((b['employees'] as { employeeId: string }[]) ?? []).map((e) => e.employeeId),
          shiftId: b['shiftId'],
          dates: datesBetween(b['from'] as string, b['to'] as string, { sundays: !!b['sundays'] }),
          ...(b['postAccessPointId'] ? { postAccessPointId: b['postAccessPointId'] } : {}),
          ...(b['postDescription'] ? { postDescription: b['postDescription'] } : {}),
        },
      }),
      result: (res) => ({
        title: 'Turnos programados',
        lines: [`Creados: ${res?.created ?? 0}`, `Omitidos: ${res?.skipped?.length ?? 0}`],
        items: (res?.skipped ?? []).slice(0, 30).map((s: any) => ({ label: s.workDate, value: s.reason === 'SHIFT_OVERLAP' ? 'Se cruza con otro turno' : s.reason === 'ON_LEAVE' ? 'Tiene licencia' : s.reason === 'DUPLICATE' ? 'Ya estaba programado' : s.reason })),
      }),
    },
    {
      key: 'coverage',
      label: 'Cobertura',
      icon: 'grid_view',
      scope: 'list',
      permission: 'shifts.create',
      writes: false,
      formTitle: 'Cobertura por puesto',
      submitLabel: 'Ver',
      initial: () => ({ from: isoDate(new Date()), to: isoDate(new Date(Date.now() + 6 * 86400000)) }),
      form: [
        {
          title: 'Rango',
          fields: [
            { key: 'from', label: 'Desde', type: 'date', required: true },
            { key: 'to', label: 'Hasta', type: 'date', required: true },
          ],
        },
      ],
      request: (_r, b) => ({ method: 'get', path: `/employee-shifts/coverage?from=${b['from']}&to=${b['to']}` }),
      result: (rows: any[]) => ({
        title: 'Cobertura',
        lines: rows?.length ? [] : ['No hay turnos programados en el rango.'],
        items: (rows ?? []).map((c) => ({ label: `${c.date} · ${c.post} · ${c.shift}`, value: `${c.people}: ${(c.employees ?? []).join(', ')}` })),
      }),
    },
    {
      key: 'swap',
      label: 'Cambiar de persona',
      icon: 'swap_horiz',
      scope: 'row',
      permission: 'shifts.update',
      visible: (r) => r.status === 'scheduled',
      formTitle: 'Cambio de turno',
      submitLabel: 'Cambiar',
      form: [
        {
          title: 'Reemplazo',
          description: 'El titular queda como "cambiado" y el reemplazo recibe el mismo turno.',
          fields: [{ key: 'replacedByEmployeeId', label: 'Reemplazo', type: 'relation', relation: EMPLOYEES_SOURCE, required: true }],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/employee-shifts/${r.id}/swap`, body }),
      successMessage: () => 'Turno cambiado',
    },
    {
      key: 'absent',
      label: 'Marcar ausencia',
      icon: 'person_off',
      scope: 'row',
      permission: 'shifts.update',
      visible: (r) => r.status === 'scheduled',
      confirm: (r) => ({ title: '¿Marcar ausencia?', message: `${employeeName(r)} no se presentó al turno del ${r.workDate}.`, confirmLabel: 'Marcar ausencia' }),
      request: (r) => ({ method: 'patch', path: `/employee-shifts/${r.id}`, body: { status: 'absent' } }),
      successMessage: () => 'Ausencia registrada',
    },
    {
      key: 'cancel',
      label: 'Cancelar',
      icon: 'event_busy',
      scope: 'row',
      tone: 'danger',
      permission: 'shifts.update',
      visible: (r) => r.status === 'scheduled',
      confirm: () => ({ title: '¿Cancelar el turno?', confirmLabel: 'Cancelar turno' }),
      request: (r) => ({ method: 'patch', path: `/employee-shifts/${r.id}`, body: { status: 'cancelled' } }),
      successMessage: () => 'Turno cancelado',
    },
  ],
};

// ---------- asistencia (marcaciones) ----------

const markForm: FormSection[] = [
  {
    title: 'Marcación',
    fields: [
      forEmployeeField,
      { key: 'source', label: 'Medio', type: 'select', options: optionsOf(CHECK_SOURCES), default: 'manual' },
    ],
  },
];

export const ATTENDANCE_RESOURCE: ResourceConfig = {
  endpoint: '/attendance',
  permission: 'attendance',
  labels: { singular: 'marcación', plural: 'Asistencia', withArticle: 'la marcación', create: 'Registrar entrada' },
  icon: 'how_to_reg',
  basePath: `${BASE}/asistencia`,
  tabs: HR_TABS,
  searchable: false,
  creatable: false,
  editable: false,
  deletable: false,
  emptyMessage: 'Aquí aparecen las entradas y salidas del personal contra su turno.',
  exportName: 'asistencia',
  columns: [
    { key: 'workDate', header: 'Fecha', type: 'date', sortable: true },
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'shift', header: 'Turno', value: (r: any) => r.employeeShift?.shift?.code ?? 'Sin turno', hideOnMobile: true },
    { key: 'checkInAt', header: 'Entrada', type: 'datetime', sortable: true },
    { key: 'checkOutAt', header: 'Salida', type: 'datetime' },
    { key: 'workedMinutes', header: 'Trabajado', value: (r: any) => hours(r.workedMinutes), align: 'end', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'attendance' },
  ],
  filters: [
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE, permission: HR },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ATTENDANCE_STATUSES) },
  ],
  form: [],
  title: (r) => `${employeeName(r)} · ${r.workDate}`,
  subtitle: (r) => (r.employeeShift?.shift ? `Turno ${shiftLabel(r.employeeShift.shift)}` : 'Sin turno programado'),
  status: (r) => r.status,
  statusDomain: 'attendance',
  detail: [
    {
      title: 'Marcación',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'checkInAt', header: 'Entrada', type: 'datetime' },
        { key: 'checkInSource', header: 'Medio de entrada', labels: CHECK_SOURCES },
        { key: 'checkOutAt', header: 'Salida', type: 'datetime' },
        { key: 'checkOutSource', header: 'Medio de salida', labels: CHECK_SOURCES },
        { key: 'workedMinutes', header: 'Tiempo trabajado', value: (r: any) => hours(r.workedMinutes) },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  actions: [
    {
      key: 'check-in',
      label: 'Registrar entrada',
      icon: 'login',
      scope: 'list',
      tone: 'primary',
      permission: 'attendance.create',
      formTitle: 'Registrar entrada',
      submitLabel: 'Registrar',
      form: markForm,
      request: (_r, b) => ({ method: 'post', path: '/attendance/check-in', body: selfPayload(b) }),
      successMessage: (res) => (res?.lateMinutes ? `Entrada registrada con ${res.lateMinutes} min de retraso` : 'Entrada registrada'),
    },
    {
      key: 'check-out',
      label: 'Registrar salida',
      icon: 'logout',
      scope: 'list',
      permission: 'attendance.create',
      formTitle: 'Registrar salida',
      submitLabel: 'Registrar',
      form: markForm,
      request: (_r, b) => ({ method: 'post', path: '/attendance/check-out', body: selfPayload(b) }),
      successMessage: () => 'Salida registrada',
    },
    {
      key: 'summary',
      label: 'Resumen por empleado',
      icon: 'summarize',
      scope: 'list',
      permission: HR,
      writes: false,
      formTitle: 'Resumen de asistencia',
      submitLabel: 'Ver',
      initial: () => {
        const t = new Date();
        return { from: isoDate(new Date(t.getFullYear(), t.getMonth(), 1)), to: isoDate(t) };
      },
      form: [
        {
          title: 'Rango',
          fields: [
            { key: 'from', label: 'Desde', type: 'date', required: true },
            { key: 'to', label: 'Hasta', type: 'date', required: true },
          ],
        },
      ],
      request: (_r, b) => ({ method: 'get', path: `/attendance/summary?from=${b['from']}&to=${b['to']}` }),
      result: (rows: any[]) => ({
        title: 'Asistencia por empleado',
        lines: rows?.length ? [] : ['Sin empleados activos.'],
        items: (rows ?? []).map((e) => ({
          label: e.full_name,
          value: `${e.days_present}/${e.shifts_scheduled} turnos · ${e.late_count} tarde · ${e.absences} ausencias · ${formatNumber(e.worked_hours, 1)} h`,
        })),
      }),
    },
    {
      key: 'adjust',
      label: 'Corregir',
      icon: 'edit_calendar',
      scope: 'row',
      inList: true,
      permission: HR,
      formTitle: 'Corregir marcación',
      submitLabel: 'Guardar',
      initial: (r) => ({ checkInAt: r.checkInAt, checkOutAt: r.checkOutAt, status: r.status }),
      form: [
        {
          title: 'Marcación',
          description: 'Queda registrado quién hizo la corrección.',
          fields: [
            { key: 'checkInAt', label: 'Entrada', type: 'datetime' },
            { key: 'checkOutAt', label: 'Salida', type: 'datetime' },
            { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ATTENDANCE_STATUSES), required: true },
            { key: 'notes', label: 'Motivo de la corrección', type: 'text', required: true, minLength: 3, maxLength: 1000, full: true },
          ],
        },
      ],
      request: (r, body) => ({ method: 'patch', path: `/attendance/${r.id}`, body }),
      successMessage: () => 'Marcación corregida',
    },
  ],
};

// ---------- permisos y licencias ----------

const decide = (endpoint: string, noun: string) => [
  {
    key: 'approve',
    label: 'Aprobar',
    icon: 'check',
    scope: 'row' as const,
    inList: true,
    tone: 'primary' as const,
    permission: HR,
    visible: (r: any) => r.status === 'pending',
    confirm: (r: any) => ({ title: `¿Aprobar ${noun}?`, message: employeeName(r), confirmLabel: 'Aprobar' }),
    request: (r: any) => ({ method: 'post' as const, path: `${endpoint}/${r.id}/approve` }),
    successMessage: () => 'Aprobada',
  },
  {
    key: 'reject',
    label: 'Rechazar',
    icon: 'close',
    scope: 'row' as const,
    inList: true,
    permission: HR,
    visible: (r: any) => r.status === 'pending',
    formTitle: `Rechazar ${noun}`,
    submitLabel: 'Rechazar',
    form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea' as const, required: true, minLength: 3, maxLength: 500, full: true }] }],
    request: (r: any, body: Record<string, unknown>) => ({ method: 'post' as const, path: `${endpoint}/${r.id}/reject`, body }),
    successMessage: () => 'Rechazada',
  },
  {
    key: 'cancel',
    label: 'Cancelar',
    icon: 'block',
    scope: 'row' as const,
    permission: 'attendance.create',
    visible: (r: any) => r.status === 'pending' || r.status === 'approved',
    confirm: () => ({ title: `¿Cancelar ${noun}?`, confirmLabel: 'Cancelar solicitud' }),
    request: (r: any) => ({ method: 'post' as const, path: `${endpoint}/${r.id}/cancel` }),
    successMessage: () => 'Cancelada',
  },
];

export const LEAVES_RESOURCE: ResourceConfig = {
  endpoint: '/leave-requests',
  permission: 'attendance',
  labels: { singular: 'solicitud', plural: 'Permisos y licencias', withArticle: 'la solicitud', create: 'Nueva solicitud' },
  icon: 'event_busy',
  basePath: `${BASE}/permisos`,
  tabs: HR_TABS,
  searchable: false,
  exportName: 'permisos',
  columns: [
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'leaveType', header: 'Tipo', labels: LEAVE_TYPES },
    { key: 'startDate', header: 'Desde', type: 'date', sortable: true },
    { key: 'endDate', header: 'Hasta', type: 'date' },
    { key: 'daysCount', header: 'Días', type: 'number', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'hrreq' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(REQUEST_STATUSES) },
    { key: 'leaveType', label: 'Tipo', type: 'select', options: optionsOf(LEAVE_TYPES) },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE, permission: HR },
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
  ],
  form: [{ title: 'Solicitud', description: 'Las vacaciones se descuentan de los días causados al aprobarse.', fields: leaveFields(true) }],
  toPayload: (b) => selfPayload(b),
  editable: false,
  deletable: false,
  title: (r) => `${LEAVE_TYPES[r.leaveType] ?? r.leaveType} · ${employeeName(r)}`,
  subtitle: (r) => `${r.startDate} → ${r.endDate}`,
  status: (r) => r.status,
  statusDomain: 'hrreq',
  detail: [
    {
      title: 'Solicitud',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'leaveType', header: 'Tipo', labels: LEAVE_TYPES },
        { key: 'startDate', header: 'Desde', type: 'date' },
        { key: 'endDate', header: 'Hasta', type: 'date' },
        { key: 'daysCount', header: 'Días', type: 'number' },
        { key: 'isPaid', header: 'Remunerada', type: 'boolean' },
        { key: 'reason', header: 'Motivo' },
        { key: 'requestedAt', header: 'Solicitada', type: 'datetime' },
        { key: 'approvedAt', header: 'Decidida', type: 'datetime' },
        { key: 'rejectionReason', header: 'Motivo del rechazo' },
      ],
    },
  ],
  actions: decide('/leave-requests', 'la solicitud'),
};

// ---------- horas extra ----------

export const OVERTIME_RESOURCE: ResourceConfig = {
  endpoint: '/overtime',
  permission: 'attendance',
  labels: { singular: 'registro de horas extra', plural: 'Horas extra', withArticle: 'el registro', create: 'Registrar horas extra' },
  icon: 'more_time',
  basePath: `${BASE}/horas-extra`,
  tabs: HR_TABS,
  searchable: false,
  editable: false,
  deletable: false,
  exportName: 'horas-extra',
  columns: [
    { key: 'workDate', header: 'Fecha', type: 'date', sortable: true },
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'overtimeType', header: 'Tipo', labels: OVERTIME_TYPES, hideOnMobile: true },
    { key: 'hours', header: 'Horas', type: 'number' },
    { key: 'amount', header: 'Valor', type: 'money', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'hrreq' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(REQUEST_STATUSES), default: 'pending' },
    { key: 'overtimeType', label: 'Tipo', type: 'select', options: optionsOf(OVERTIME_TYPES) },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE, permission: HR },
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
  ],
  form: [{ title: 'Horas extra', description: 'El valor se calcula al aprobarse, con el salario del contrato y el recargo legal.', fields: overtimeFields(true) }],
  toPayload: (b) => selfPayload(b),
  title: (r) => `${employeeName(r)} · ${r.workDate}`,
  subtitle: (r) => OVERTIME_TYPES[r.overtimeType] ?? r.overtimeType,
  status: (r) => r.status,
  statusDomain: 'hrreq',
  detail: [
    {
      title: 'Horas extra',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'overtimeType', header: 'Tipo', labels: OVERTIME_TYPES },
        { key: 'hours', header: 'Horas', type: 'number' },
        { key: 'multiplier', header: 'Recargo', value: (r: any) => (r.multiplier ? `× ${formatNumber(r.multiplier, 2)}` : null) },
        { key: 'hourlyRate', header: 'Valor hora', type: 'money' },
        { key: 'amount', header: 'Valor', type: 'money' },
        { key: 'approvedAt', header: 'Decidida', type: 'datetime' },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  actions: decide('/overtime', 'las horas extra'),
};

// ---------- novedades ----------

export const NOVELTIES_RESOURCE: ResourceConfig = {
  endpoint: '/employee-novelties',
  permission: 'employees',
  labels: { singular: 'novedad', plural: 'Novedades', withArticle: 'la novedad', create: 'Nueva novedad' },
  icon: 'report',
  basePath: `${BASE}/novedades`,
  tabs: HR_TABS,
  searchPlaceholder: 'Buscar en la descripción',
  emptyMessage: 'Llamados de atención, felicitaciones, accidentes e incidentes del personal.',
  columns: [
    { key: 'noveltyDate', header: 'Fecha', type: 'date', sortable: true },
    { key: 'employee.person.fullName', header: 'Empleado', primary: true },
    { key: 'noveltyType', header: 'Tipo', labels: NOVELTY_TYPES },
    { key: 'description', header: 'Descripción', hideOnMobile: true },
    { key: 'amount', header: 'Valor', type: 'money', hideOnMobile: true },
  ],
  filters: [
    { key: 'noveltyType', label: 'Tipo', type: 'select', options: optionsOf(NOVELTY_TYPES) },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE },
    { key: 'affectsPayroll', label: 'Nómina', type: 'boolean', options: [{ value: true, label: 'Afectan la nómina' }] },
  ],
  form: [{ title: 'Novedad', fields: noveltyFields(true) }],
  title: (r) => `${NOVELTY_TYPES[r.noveltyType] ?? r.noveltyType} · ${employeeName(r)}`,
  subtitle: (r) => r.noveltyDate,
  detail: [
    {
      title: 'Novedad',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado', link: (r: any) => [BASE, 'empleados', r.employeeId] },
        { key: 'noveltyType', header: 'Tipo', labels: NOVELTY_TYPES },
        { key: 'noveltyDate', header: 'Fecha', type: 'date' },
        { key: 'description', header: 'Descripción' },
        { key: 'affectsPayroll', header: 'Afecta la nómina', type: 'boolean' },
        { key: 'amount', header: 'Valor', type: 'money' },
      ],
    },
  ],
};

// ---------- tareas ----------

const taskStatus = (key: string, label: string, icon: string, to: string, from: string[], permission = 'tasks.update') => ({
  key,
  label,
  icon,
  scope: 'row' as const,
  inList: key === 'complete',
  permission,
  visible: (r: any) => from.includes(r.status),
  request: (r: any) => ({ method: 'patch' as const, path: `/employee-tasks/${r.id}`, body: { status: to } }),
  successMessage: () => (to === 'completed' ? 'Tarea completada' : to === 'cancelled' ? 'Tarea cancelada' : 'Tarea en curso'),
});

export const TASKS_RESOURCE: ResourceConfig = {
  endpoint: '/employee-tasks',
  permission: 'tasks',
  labels: { singular: 'tarea', plural: 'Tareas del personal', withArticle: 'la tarea', create: 'Nueva tarea' },
  icon: 'task_alt',
  basePath: `${BASE}/tareas`,
  tabs: HR_TABS,
  searchPlaceholder: 'Buscar tarea',
  emptyMessage: 'Rondas, aseo y revisiones del día a día. Cada empleado ve y avanza las suyas.',
  columns: [
    { key: 'title', header: 'Tarea', primary: true },
    { key: 'employee.person.fullName', header: 'Empleado' },
    { key: 'priority', header: 'Prioridad', labels: TASK_PRIORITIES, hideOnMobile: true },
    { key: 'dueAt', header: 'Para', type: 'datetime', sortable: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'task' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(EMPLOYEE_TASK_STATUSES) },
    { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(TASK_PRIORITIES) },
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: ALL_EMPLOYEES_SOURCE, permission: 'tasks.create' },
    { key: 'overdue', label: 'Plazo', type: 'boolean', options: [{ value: true, label: 'Vencidas' }] },
  ],
  form: [{ title: 'Tarea', fields: taskFields(true) }],
  permissions: { update: 'tasks.create' },
  editable: (r) => r.status === 'pending' || r.status === 'in_progress',
  deletable: (r) => r.status === 'pending',
  title: (r) => r.title,
  subtitle: (r) => employeeName(r),
  status: (r) => r.status,
  statusDomain: 'task',
  detail: [
    {
      title: 'Tarea',
      fields: [
        { key: 'employee.person.fullName', header: 'Empleado' },
        { key: 'priority', header: 'Prioridad', labels: TASK_PRIORITIES },
        { key: 'dueAt', header: 'Para', type: 'datetime' },
        { key: 'locationDescription', header: 'Lugar' },
        { key: 'description', header: 'Detalle' },
        { key: 'completedAt', header: 'Completada', type: 'datetime' },
      ],
    },
  ],
  actions: [
    taskStatus('start', 'Empezar', 'play_arrow', 'in_progress', ['pending', 'overdue']),
    taskStatus('complete', 'Completar', 'check', 'completed', ['pending', 'in_progress', 'overdue']),
    { ...taskStatus('cancel', 'Cancelar', 'block', 'cancelled', ['pending', 'in_progress', 'overdue'], 'tasks.create'), tone: 'danger' as const },
  ],
};

// ---------- nómina ----------

const money = (v: unknown) => formatMoney(v);

export const PAYROLL_RESOURCE: ResourceConfig = {
  endpoint: '/payroll-periods',
  permission: 'payroll',
  feature: 'payroll',
  labels: { singular: 'nómina', plural: 'Nómina', withArticle: 'la nómina', create: 'Nuevo periodo' },
  icon: 'account_balance',
  basePath: `${BASE}/nomina`,
  tabs: HR_TABS,
  searchable: false,
  emptyMessage: 'Crea el periodo, liquídalo, revisa los ajustes y apruébalo para generar los desprendibles.',
  columns: [
    { key: 'period', header: 'Periodo', primary: true, value: (r: any) => periodLabel(r) },
    { key: 'periodType', header: 'Tipo', labels: PAYROLL_PERIOD_TYPES, hideOnMobile: true },
    { key: 'periodStart', header: 'Desde', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'periodEnd', header: 'Hasta', type: 'date', hideOnMobile: true },
    { key: 'paymentDate', header: 'Pago', type: 'date' },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'payroll' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(PAYROLL_STATUSES) },
    { key: 'periodType', label: 'Tipo', type: 'select', options: optionsOf(PAYROLL_PERIOD_TYPES) },
  ],
  form: [
    {
      title: 'Periodo',
      fields: [
        { key: 'periodType', label: 'Tipo', type: 'select', options: optionsOf(PAYROLL_PERIOD_TYPES), required: true, default: 'monthly' },
        { key: 'year', label: 'Año', type: 'number', min: 2000, max: 2100, default: new Date().getFullYear(), requiredWhen: (v) => v['periodType'] !== 'weekly', visibleWhen: (v) => v['periodType'] !== 'weekly' },
        { key: 'month', label: 'Mes', type: 'select', options: optionsOf(MONTHS), default: String(new Date().getMonth() + 1), requiredWhen: (v) => v['periodType'] !== 'weekly', visibleWhen: (v) => v['periodType'] !== 'weekly' },
        {
          key: 'half',
          label: 'Quincena',
          type: 'select',
          options: [{ value: '1', label: 'Primera (1 al 15)' }, { value: '2', label: 'Segunda (16 al último día)' }],
          default: '1',
          visibleWhen: (v) => v['periodType'] === 'biweekly',
        },
        { key: 'weekStart', label: 'Primer día de la semana', type: 'date', visibleWhen: (v) => v['periodType'] === 'weekly', requiredWhen: (v) => v['periodType'] === 'weekly' },
        { key: 'paymentDate', label: 'Fecha de pago', type: 'date' },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
  ],
  toPayload: (b) => ({
    periodType: b['periodType'],
    ...payrollPeriodRange(b),
    ...(b['paymentDate'] ? { paymentDate: b['paymentDate'] } : {}),
    ...(b['notes'] ? { notes: b['notes'] } : {}),
  }),
  // GET /payroll-periods/:id devuelve { period, entries, totals }.
  fromDetail: (res) => ({ ...res.period, entries: res.entries, totals: res.totals }),
  editable: false,
  deletable: (r) => r.status === 'draft',
  title: (r) => `Nómina ${periodLabel(r).replace(/^./, (c) => c.toLowerCase())}`,
  subtitle: (r) => `${PAYROLL_PERIOD_TYPES[r.periodType] ?? r.periodType} · ${r.periodStart} a ${r.periodEnd}`,
  status: (r) => r.status,
  statusDomain: 'payroll',
  detail: [
    {
      title: 'Totales',
      fields: [
        { key: 'totals.employees', header: 'Empleados', type: 'number' },
        { key: 'totals.earnings', header: 'Devengado', type: 'money' },
        { key: 'totals.deductions', header: 'Deducciones', type: 'money' },
        { key: 'totals.netPay', header: 'Neto a pagar', type: 'money' },
        { key: 'totals.employerContributions', header: 'Aportes del empleador', type: 'money' },
        { key: 'totals.provisions', header: 'Provisiones (prestaciones)', type: 'money' },
        { key: 'totals.employerCost', header: 'Costo total', type: 'money' },
        { key: 'paymentDate', header: 'Fecha de pago', type: 'date' },
      ],
    },
  ],
  detailPanels: [PayrollEntriesPanelComponent],
  actions: [
    {
      key: 'calculate',
      label: 'Liquidar',
      icon: 'calculate',
      scope: 'row',
      tone: 'primary',
      permission: 'payroll.update',
      visible: (r) => r.status === 'draft' || r.status === 'calculated',
      confirm: (r) => ({
        title: r.status === 'calculated' ? '¿Volver a liquidar?' : '¿Liquidar la nómina?',
        message: 'Toma los contratos, licencias, ausencias y horas extra aprobadas del periodo. Los ajustes manuales se conservan.',
        confirmLabel: 'Liquidar',
      }),
      request: (r) => ({ method: 'post', path: `/payroll-periods/${r.id}/calculate` }),
      result: (res) => ({
        title: 'Nómina liquidada',
        lines: [`Empleados: ${res?.totals?.employees ?? 0}`, `Neto a pagar: ${money(res?.totals?.netPay)}`, `Costo total: ${money(res?.totals?.employerCost)}`],
        warnings: res?.skippedEmployees ? [`${res.skippedEmployees} empleado(s) sin días laborados en el periodo.`] : [],
      }),
    },
    {
      key: 'approve',
      label: 'Aprobar',
      icon: 'verified',
      scope: 'row',
      tone: 'primary',
      permission: 'payroll.approve',
      visible: (r) => r.status === 'calculated',
      confirm: () => ({ title: '¿Aprobar la nómina?', message: 'Se generan los desprendibles y ya no se puede ajustar sin reabrirla.', confirmLabel: 'Aprobar' }),
      request: (r) => ({ method: 'post', path: `/payroll-periods/${r.id}/approve` }),
      successMessage: () => 'Nómina aprobada: desprendibles generados',
    },
    {
      key: 'pay',
      label: 'Registrar pago',
      icon: 'payments',
      scope: 'row',
      tone: 'primary',
      permission: 'payroll.approve',
      visible: (r) => r.status === 'approved',
      formTitle: 'Registrar pago de la nómina',
      submitLabel: 'Registrar pago',
      initial: (r) => ({ paymentDate: r.paymentDate ?? isoDate(new Date()) }),
      form: [
        {
          title: 'Pago',
          fields: [
            { key: 'paymentMethod', label: 'Medio', type: 'select', options: optionsOf(PAYROLL_PAYMENT_METHODS), default: 'bank_transfer', required: true },
            { key: 'paymentDate', label: 'Fecha', type: 'date' },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/payroll-periods/${r.id}/pay`, body }),
      successMessage: () => 'Nómina pagada',
    },
    {
      key: 'reopen',
      label: 'Reabrir',
      icon: 'lock_open',
      scope: 'row',
      permission: 'payroll.approve',
      visible: (r) => r.status === 'approved',
      confirm: () => ({ title: '¿Reabrir la nómina?', message: 'Se anulan los desprendibles para poder ajustar y volver a aprobar.', confirmLabel: 'Reabrir' }),
      request: (r) => ({ method: 'post', path: `/payroll-periods/${r.id}/reopen` }),
      successMessage: () => 'Nómina reabierta',
    },
    {
      key: 'expense',
      label: 'Generar gasto',
      icon: 'receipt_long',
      scope: 'row',
      permission: 'payroll.approve',
      visible: (r) => r.status === 'approved' || r.status === 'paid',
      confirm: () => ({ title: '¿Generar el gasto de la nómina?', message: 'Crea un gasto en borrador por el neto pagado (categoría NOMINA).', confirmLabel: 'Generar' }),
      request: (r) => ({ method: 'post', path: `/payroll-periods/${r.id}/expense` }),
      result: (res) => ({ title: 'Gasto generado', lines: [`Gasto ${res?.expense?.expenseNumber ?? ''} en borrador por ${money(res?.expense?.subtotal)}.`] }),
    },
  ],
};

// ---------- cargos ----------

export const JOB_POSITIONS_RESOURCE: ResourceConfig = {
  endpoint: '/job-positions',
  permission: 'employees',
  labels: { singular: 'cargo', plural: 'Cargos', withArticle: 'el cargo', create: 'Nuevo cargo' },
  icon: 'badge',
  basePath: `${BASE}/cargos`,
  tabs: HR_TABS,
  searchPlaceholder: 'Buscar por código o nombre',
  columns: [
    { key: 'code', header: 'Código', sortable: true, width: '7rem' },
    { key: 'name', header: 'Cargo', primary: true, sortable: true },
    { key: 'category', header: 'Área', labels: JOB_CATEGORIES },
    { key: 'baseSalary', header: 'Salario de referencia', type: 'money', hideOnMobile: true },
    { key: 'isActive', header: 'Activo', type: 'boolean' },
  ],
  filters: [{ key: 'category', label: 'Área', type: 'select', options: optionsOf(JOB_CATEGORIES) }],
  form: [
    {
      title: 'Cargo',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. VIG' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 120, placeholder: 'Ej. Vigilante' },
        { key: 'category', label: 'Área', type: 'select', options: optionsOf(JOB_CATEGORIES), default: 'other' },
        { key: 'baseSalary', label: 'Salario de referencia', type: 'decimal', min: 0 },
        { key: 'isActive', label: 'Activo', type: 'boolean', default: true },
        { key: 'description', label: 'Funciones', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
  ],
  title: (r) => r.name,
  subtitle: (r) => [r.code, JOB_CATEGORIES[r.category]].filter(Boolean).join(' · '),
  detail: [
    {
      title: 'Cargo',
      fields: [
        { key: 'category', header: 'Área', labels: JOB_CATEGORIES },
        { key: 'baseSalary', header: 'Salario de referencia', type: 'money' },
        { key: 'isActive', header: 'Activo', type: 'boolean' },
        { key: 'description', header: 'Funciones' },
      ],
    },
  ],
};
