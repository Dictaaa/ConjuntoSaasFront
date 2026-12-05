import { ACTIVE_FILTER, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { BANK_ACCOUNT_TYPES, EXPENSE_PAYMENT_METHODS, EXPENSE_STATUSES, activeStatus } from '../../shared/catalogs/labels';
import { BANK_ACCOUNTS_SOURCE, EXPENSE_CATEGORIES_SOURCE, PROVIDERS_SOURCE } from '../../shared/catalogs/relations';
import { formatMoney } from '../../shared/format/format';
import { ExpensesSummaryPanelComponent } from './components/expenses-summary-panel/expenses-summary-panel.component';
import { FINANCE_BASE } from './finance.resources';

/**
 * Gastos del conjunto (backend: /expenses · expenses.service.js): cuentas por pagar a proveedores, nómina y servicios, sus
 * pagos (comprobantes de egreso), categorías y cuentas bancarias. Ciclo: borrador → por pagar → abonado → pagado (o anulado).
 */
export const EXPENSES_BASE = `${FINANCE_BASE}/gastos`;
const BASE = EXPENSES_BASE;

export const EXPENSE_TABS: ResourceTab[] = [
  { label: 'Gastos', link: BASE, permission: 'expenses.view', exact: true },
  { label: 'Egresos', link: `${BASE}/egresos`, permission: 'expenses.view' },
  { label: 'Categorías', link: `${BASE}/categorias`, permission: 'expenses.view' },
  { label: 'Cuentas bancarias', link: `${BASE}/cuentas`, permission: 'bank_accounts.view' },
];

const n = (v: unknown) => Number(v) || 0;
const money = (v: unknown) => formatMoney(v);
const nullIfEmpty = (v: unknown) => (v === '' || v === undefined ? null : v);
const pad = (x: number) => String(x).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Se le puede registrar un pago. */
export const isPayable = (e: any) => ['approved', 'partially_paid'].includes(e?.status);
/** Vencido: por pagar con vencimiento anterior a hoy. */
export const isOverdue = (e: any, today = todayIso()) => isPayable(e) && !!e?.dueDate && String(e.dueDate).slice(0, 10) < today;
/** Total del gasto como lo calcula la BD: subtotal + IVA − retenciones. */
export const expenseTotal = (v: Record<string, unknown>) => n(v['subtotal']) + n(v['taxTotal']) - n(v['withholdingTotal']);
export const providerName = (p: any) => p?.tradeName || p?.legalName || null;
/** Pagos que se pueden reversar. */
export const confirmedPayments = (e: any): any[] => (e?.expensePayments ?? []).filter((p: any) => p.status === 'confirmed');

const reasonForm = (hint: string): FormSection[] => [
  { title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 5, maxLength: 500, full: true, hint }] },
];

const NULLABLE = ['expenseCategoryId', 'providerId', 'providerInvoiceNumber', 'expenseDate', 'dueDate', 'notes'];

/** Formulario → cuerpo: vacíos como null (la fecha del gasto vacía la pone el backend: hoy). */
export function expensePayload(b: Record<string, unknown>, mode: 'create' | 'edit'): Record<string, unknown> {
  const out: Record<string, unknown> = { ...b };
  for (const k of NULLABLE) if (k in out) out[k] = nullIfEmpty(out[k]);
  if (mode === 'create' && out['expenseDate'] === null) delete out['expenseDate'];
  for (const k of ['taxTotal', 'withholdingTotal']) if (k in out) out[k] = n(out[k]);
  return out;
}

const valuesSection: FormSection = {
  title: 'Valores',
  description: 'El total es subtotal + IVA − retenciones.',
  fields: [
    { key: 'subtotal', label: 'Subtotal', type: 'decimal', required: true, min: 0, step: 0.01, suffix: '$' },
    { key: 'taxTotal', label: 'IVA', type: 'decimal', min: 0, step: 0.01, default: 0, suffix: '$' },
    { key: 'withholdingTotal', label: 'Retenciones', help: 'Retención en la fuente, ICA u otras que el conjunto descuenta al pagarle al proveedor. Se restan del valor que se le paga.', type: 'decimal', min: 0, step: 0.01, default: 0, suffix: '$', hint: 'Retefuente, ReteICA y ReteIVA' },
  ],
};

export const EXPENSES_RESOURCE: ResourceConfig = {
  endpoint: '/expenses',
  permission: 'expenses',
  icon: 'shopping_cart',
  basePath: BASE,
  tabs: EXPENSE_TABS,
  labels: { singular: 'gasto', plural: 'Gastos', withArticle: 'el gasto', create: 'Nuevo gasto' },
  searchPlaceholder: 'Buscar por número, descripción o factura del proveedor',
  emptyMessage: 'Registra las facturas de proveedores y servicios. La nómina y las órdenes de trabajo también generan gastos.',
  exportName: 'gastos',
  defaultSort: { field: 'expenseDate', direction: 'desc' },
  listPanels: [ExpensesSummaryPanelComponent],

  columns: [
    { key: 'expenseNumber', header: 'Número', sortable: true, primary: true },
    { key: 'description', header: 'Descripción' },
    { key: 'provider', header: 'Proveedor', value: (e) => providerName(e.provider), hideOnMobile: true },
    { key: 'expenseCategory.name', header: 'Categoría', hideOnMobile: true },
    { key: 'expenseDate', header: 'Fecha', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'dueDate', header: 'Vence', type: 'date', sortable: true },
    { key: 'total', header: 'Total', type: 'money', sortable: true },
    { key: 'balance', header: 'Saldo', type: 'money', sortable: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'expense' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(EXPENSE_STATUSES) },
    { key: 'overdue', label: 'Solo vencidos', type: 'boolean' },
    { key: 'expenseCategoryId', label: 'Categoría', type: 'relation', relation: EXPENSE_CATEGORIES_SOURCE },
    { key: 'providerId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE },
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
  ],

  form: [
    {
      title: 'Gasto',
      fields: [
        { key: 'description', label: 'Descripción', type: 'textarea', required: true, minLength: 3, maxLength: 2000, full: true },
        { key: 'expenseCategoryId', label: 'Categoría', type: 'relation', relation: EXPENSE_CATEGORIES_SOURCE, hint: 'Obligatoria para aprobarlo' },
        { key: 'providerId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE },
        { key: 'providerInvoiceNumber', label: 'Factura del proveedor', type: 'text', maxLength: 60 },
        { key: 'expenseDate', label: 'Fecha del gasto', type: 'date', hint: 'Si la dejas vacía, hoy' },
        { key: 'dueDate', label: 'Fecha de vencimiento', type: 'date' },
      ],
    },
    valuesSection,
    { title: 'Notas', fields: [{ key: 'notes', label: 'Notas internas', type: 'textarea', maxLength: 2000, full: true }] },
  ],
  toPayload: expensePayload,
  editable: (e) => e.status === 'draft',
  deletable: (e) => e.status === 'draft',

  title: (e) => e.expenseNumber,
  subtitle: (e) => [providerName(e.provider), money(e.total)].filter(Boolean).join(' · '),
  status: (e) => e.status,
  statusDomain: 'expense',
  detail: [
    {
      title: 'Gasto',
      fields: [
        { key: 'description', header: 'Descripción' },
        { key: 'expenseCategory.name', header: 'Categoría' },
        { key: 'provider', header: 'Proveedor', value: (e) => providerName(e.provider) },
        { key: 'providerInvoiceNumber', header: 'Factura del proveedor' },
        { key: 'expenseDate', header: 'Fecha', type: 'date' },
        { key: 'dueDate', header: 'Vence', type: 'date' },
        { key: 'origin', header: 'Origen', value: (e) => (e.workOrders?.length ? `Orden de trabajo ${e.workOrders[0].orderNumber}` : e.payrollEntryCount ? 'Nómina' : e.contract ? `Contrato ${e.contract.contractNumber}` : 'Registro manual') },
        { key: 'approvedAt', header: 'Aprobado', value: (e) => (e.approvedAt ? [e.approvedByUser?.firstName, e.approvedByUser?.lastName].filter(Boolean).join(' ') || 'Sí' : null) },
        { key: 'notes', header: 'Notas' },
      ],
    },
    {
      title: 'Valores',
      fields: [
        { key: 'subtotal', header: 'Subtotal', type: 'money' },
        { key: 'taxTotal', header: 'IVA', type: 'money' },
        { key: 'withholdingTotal', header: 'Retenciones', type: 'money' },
        { key: 'total', header: 'Total', type: 'money' },
        { key: 'amountPaid', header: 'Pagado', type: 'money' },
        { key: 'balance', header: 'Saldo', type: 'money' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Pagos (comprobantes de egreso)',
      rows: (e) => e.expensePayments,
      emptyMessage: 'Sin pagos registrados.',
      columns: [
        { key: 'paymentNumber', header: 'Comprobante' },
        { key: 'paymentDate', header: 'Fecha', type: 'date' },
        { key: 'paymentMethod', header: 'Medio', labels: EXPENSE_PAYMENT_METHODS },
        { key: 'bankAccount.bankName', header: 'Cuenta' },
        { key: 'reference', header: 'Referencia' },
        { key: 'amount', header: 'Valor', type: 'money' },
        { key: 'status', header: 'Estado', type: 'status' },
      ],
      footer: (e) => [{ label: 'Pagado', value: money(e.amountPaid) }, { label: 'Saldo', value: money(e.balance) }],
    },
  ],

  actions: [
    {
      key: 'approve', label: 'Aprobar', icon: 'task_alt', scope: 'row', permission: 'expenses.approve', tone: 'primary',
      visible: (e) => e.status === 'draft',
      confirm: (e) => ({ title: 'Aprobar gasto', message: `${e.expenseNumber} por ${money(e.total)} queda por pagar y ya no se edita (solo vencimiento y notas).`, confirmLabel: 'Aprobar' }),
      request: (e) => ({ method: 'post', path: `/expenses/${e.id}/approve` }),
      successMessage: () => 'Gasto aprobado',
    },
    {
      key: 'pay', label: 'Registrar pago', icon: 'payments', scope: 'row', permission: 'expenses.update', tone: 'primary', inList: true,
      visible: isPayable,
      formTitle: 'Registrar pago', submitLabel: 'Registrar pago',
      form: (e) => [{
        title: `Saldo por pagar: ${money(e.balance)}`,
        fields: [
          { key: 'amount', label: 'Valor', type: 'decimal', required: true, min: 0.01, max: n(e.balance), step: 0.01, suffix: '$' },
          { key: 'paymentDate', label: 'Fecha del pago', type: 'date', required: true },
          { key: 'paymentMethod', label: 'Medio de pago', type: 'select', options: optionsOf(EXPENSE_PAYMENT_METHODS), required: true },
          { key: 'bankAccountId', label: 'Cuenta de origen', type: 'relation', relation: BANK_ACCOUNTS_SOURCE },
          { key: 'reference', label: 'Referencia', type: 'text', maxLength: 100, hint: 'N.º de transferencia o cheque' },
          { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
        ],
      }],
      initial: (e) => ({ amount: n(e.balance), paymentDate: todayIso(), paymentMethod: 'bank_transfer' }),
      request: (e, b) => ({ method: 'post', path: `/expenses/${e.id}/payments`, body: {
        amount: n(b['amount']), paymentDate: b['paymentDate'], paymentMethod: b['paymentMethod'],
        bankAccountId: nullIfEmpty(b['bankAccountId']), reference: nullIfEmpty(b['reference']), notes: nullIfEmpty(b['notes']),
      } }),
      successMessage: (res) => (res?.status === 'paid' ? 'Pago registrado: el gasto quedó pagado' : `Pago registrado. Saldo: ${money(res?.balance)}`),
    },
    {
      key: 'terms', label: 'Vencimiento y notas', icon: 'edit_calendar', scope: 'row', permission: 'expenses.update',
      visible: (e) => ['approved', 'partially_paid', 'paid'].includes(e.status),
      form: [{ title: 'Datos editables', fields: [
        { key: 'dueDate', label: 'Fecha de vencimiento', type: 'date' },
        { key: 'providerInvoiceNumber', label: 'Factura del proveedor', type: 'text', maxLength: 60 },
        { key: 'notes', label: 'Notas internas', type: 'textarea', maxLength: 2000, full: true },
      ] }],
      initial: (e) => ({ dueDate: e.dueDate ? String(e.dueDate).slice(0, 10) : null, providerInvoiceNumber: e.providerInvoiceNumber ?? '', notes: e.notes ?? '' }),
      request: (e, b) => ({ method: 'patch', path: `/expenses/${e.id}`, body: {
        dueDate: nullIfEmpty(b['dueDate']), providerInvoiceNumber: nullIfEmpty(b['providerInvoiceNumber']), notes: nullIfEmpty(b['notes']),
      } }),
      successMessage: () => 'Gasto actualizado',
    },
    {
      key: 'reverse-payment', label: 'Reversar pago', icon: 'undo', scope: 'row', permission: 'expenses.approve', tone: 'danger',
      visible: (e) => confirmedPayments(e).length > 0,
      formTitle: 'Reversar pago', submitLabel: 'Reversar',
      form: (e) => [{
        title: 'Pago',
        description: 'El pago queda en el historial como reversado y el gasto vuelve a tener saldo.',
        fields: [
          { key: 'paymentId', label: 'Pago', type: 'select', required: true, full: true,
            options: confirmedPayments(e).map((p) => ({ value: p.id, label: `${p.paymentNumber} · ${money(p.amount)} · ${String(p.paymentDate).slice(0, 10)}` })) },
          { key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 5, maxLength: 500, full: true },
        ],
      }],
      initial: (e) => (confirmedPayments(e).length === 1 ? { paymentId: confirmedPayments(e)[0].id } : {}),
      request: (e, b) => ({ method: 'post', path: `/expenses/${e.id}/payments/${b['paymentId']}/reverse`, body: { reason: b['reason'] } }),
      successMessage: () => 'Pago reversado',
    },
    {
      key: 'void', label: 'Anular', icon: 'block', scope: 'row', permission: 'expenses.approve', tone: 'danger',
      visible: (e) => ['draft', 'approved'].includes(e.status) && !confirmedPayments(e).length,
      formTitle: 'Anular gasto', submitLabel: 'Anular',
      form: reasonForm('Queda en las notas del gasto y en la auditoría.'),
      request: (e, b) => ({ method: 'post', path: `/expenses/${e.id}/void`, body: { reason: b['reason'] } }),
      successMessage: () => 'Gasto anulado',
    },
  ],
};

/** Comprobantes de egreso (todos los pagos). Solo consulta: cada fila lleva a su gasto. */
export const EXPENSE_PAYMENTS_RESOURCE: ResourceConfig = {
  endpoint: '/expenses/payments',
  permission: 'expenses',
  icon: 'outbox',
  basePath: `${BASE}/egresos`,
  tabs: EXPENSE_TABS,
  labels: { singular: 'egreso', plural: 'Egresos', withArticle: 'el egreso', create: '' },
  searchPlaceholder: 'Buscar por comprobante, referencia o gasto',
  emptyMessage: 'Aquí aparecen los pagos que registres en los gastos.',
  exportName: 'egresos',
  creatable: false,
  editable: false,
  deletable: false,
  rowLink: (p) => [BASE, p.expenseId],

  columns: [
    { key: 'paymentNumber', header: 'Comprobante', primary: true },
    { key: 'paymentDate', header: 'Fecha', type: 'date' },
    { key: 'expense.expenseNumber', header: 'Gasto' },
    { key: 'provider', header: 'Proveedor', value: (p) => providerName(p.expense?.provider), hideOnMobile: true },
    { key: 'paymentMethod', header: 'Medio', labels: EXPENSE_PAYMENT_METHODS, hideOnMobile: true },
    { key: 'bankAccount.bankName', header: 'Cuenta', hideOnMobile: true },
    { key: 'amount', header: 'Valor', type: 'money' },
    { key: 'status', header: 'Estado', type: 'status' },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf({ confirmed: 'Confirmado', reversed: 'Reversado' }) },
    { key: 'bankAccountId', label: 'Cuenta', type: 'relation', relation: BANK_ACCOUNTS_SOURCE },
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
  ],
  form: [],
  title: (p) => p.paymentNumber,
};

/** Categorías de gasto (backend: /expense-categories). Se editan desde el listado. */
export const EXPENSE_CATEGORIES_RESOURCE: ResourceConfig = {
  endpoint: '/expense-categories',
  permission: 'expenses',
  icon: 'category',
  basePath: `${BASE}/categorias`,
  tabs: EXPENSE_TABS,
  labels: { singular: 'categoría', plural: 'Categorías de gasto', withArticle: 'la categoría', create: 'Nueva categoría' },
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Las categorías agrupan los gastos para el presupuesto y los informes.',
  defaultSort: { field: 'name', direction: 'asc' },
  rowLink: null,

  columns: [
    { key: 'code', header: 'Código', sortable: true },
    { key: 'name', header: 'Nombre', sortable: true, primary: true },
    { key: 'parent.name', header: 'Agrupada en', hideOnMobile: true },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [ACTIVE_FILTER],
  form: [{
    title: 'Categoría',
    fields: [
      { key: 'code', label: 'Código', type: 'text', required: true, minLength: 2, maxLength: 30, pattern: /^[A-Za-z0-9_-]+$/, messages: { pattern: 'Letras, números, guion o guion bajo' }, hint: 'Ej. VIGIL' },
      { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 150 },
      { key: 'parentId', label: 'Agrupada en', type: 'relation', relation: EXPENSE_CATEGORIES_SOURCE, hint: 'Opcional' },
      { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
    ],
  }],
  toPayload: (b) => ({ ...b, parentId: nullIfEmpty(b['parentId']) }),
  title: (c) => c.name,
};

/** Cuentas bancarias y cajas (backend: /bank-accounts). El saldo es referencial: inicial + recaudos − egresos. */
export const BANK_ACCOUNTS_RESOURCE: ResourceConfig = {
  endpoint: '/bank-accounts',
  permission: 'bank_accounts',
  icon: 'account_balance',
  basePath: `${BASE}/cuentas`,
  tabs: EXPENSE_TABS,
  labels: { singular: 'cuenta', plural: 'Cuentas bancarias', withArticle: 'la cuenta', create: 'Nueva cuenta' },
  searchPlaceholder: 'Buscar por banco, número o titular',
  emptyMessage: 'Registra las cuentas del conjunto para asociarles los recaudos y los pagos.',

  columns: [
    { key: 'bankName', header: 'Banco o caja', primary: true },
    { key: 'accountType', header: 'Tipo', labels: BANK_ACCOUNT_TYPES },
    { key: 'accountNumber', header: 'Número', hideOnMobile: true },
    { key: 'currentBalance', header: 'Saldo', type: 'money' },
    { key: 'isDefault', header: 'Principal', type: 'boolean', hideOnMobile: true },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus, hideOnMobile: true },
  ],
  filters: [{ key: 'accountType', label: 'Tipo', type: 'select', options: optionsOf(BANK_ACCOUNT_TYPES) }, ACTIVE_FILTER],
  form: [
    {
      title: 'Cuenta',
      fields: [
        { key: 'bankName', label: 'Banco o nombre de la caja', type: 'text', required: true, minLength: 2, maxLength: 100 },
        { key: 'accountType', label: 'Tipo', type: 'select', options: optionsOf(BANK_ACCOUNT_TYPES), default: 'savings', required: true },
        { key: 'accountNumber', label: 'Número de cuenta', type: 'text', maxLength: 40, visibleWhen: (v) => v['accountType'] !== 'cash' },
        { key: 'holderName', label: 'Titular', type: 'text', maxLength: 200 },
        { key: 'holderTaxId', label: 'NIT del titular', type: 'text', maxLength: 30 },
      ],
    },
    {
      title: 'Saldo inicial',
      description: 'Desde esta fecha se suman los recaudos y se restan los egresos de la cuenta.',
      fields: [
        { key: 'openingBalance', label: 'Saldo inicial', help: 'Dinero que había en la cuenta el día que empiezas a usar Habirah. Desde ese valor se suman los recaudos y se restan los pagos.', type: 'decimal', step: 0.01, default: 0, suffix: '$' },
        { key: 'openingBalanceDate', label: 'Fecha del saldo inicial', type: 'date' },
      ],
    },
    {
      title: 'Uso',
      fields: [
        { key: 'isDefault', label: 'Cuenta principal', type: 'boolean', default: false, hint: 'Se propone en los recaudos y pagos' },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
      ],
    },
  ],
  toPayload: (b) => {
    const out: Record<string, unknown> = { ...b, openingBalance: n(b['openingBalance']) };
    for (const k of ['accountNumber', 'holderName', 'holderTaxId', 'openingBalanceDate']) if (k in out) out[k] = nullIfEmpty(out[k]);
    return out;
  },
  title: (b) => b.bankName,
  subtitle: (b) => [BANK_ACCOUNT_TYPES[b.accountType], b.accountNumber].filter(Boolean).join(' · '),
  status: (b) => (b.isActive === false ? 'inactive' : null),
  detail: [
    {
      title: 'Cuenta',
      fields: [
        { key: 'accountType', header: 'Tipo', labels: BANK_ACCOUNT_TYPES },
        { key: 'accountNumber', header: 'Número' },
        { key: 'holderName', header: 'Titular' },
        { key: 'holderTaxId', header: 'NIT del titular' },
        { key: 'isDefault', header: 'Principal', type: 'boolean' },
      ],
    },
    {
      title: 'Saldo',
      fields: [
        { key: 'openingBalance', header: 'Saldo inicial', type: 'money' },
        { key: 'openingBalanceDate', header: 'Desde', type: 'date' },
        { key: 'currentBalance', header: 'Saldo actual (referencial)', type: 'money' },
      ],
    },
  ],
};
