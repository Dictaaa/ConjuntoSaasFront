import { ACTIVE_FILTER, FormValues, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { BUILDINGS_SOURCE, FEE_CONCEPTS_SOURCE, PERSONS_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import {
  CALCULATION_METHODS, FEE_CONCEPT_TYPES, INVOICE_TYPES, MONTHS, PAYMENT_METHODS, UNIT_KINDS, activeStatus,
} from '../../shared/catalogs/labels';
import { formatMoney, formatNumber } from '../../shared/format/format';
import { SettingsConfig } from '../../shared/crud/settings-page/settings.page';

export const FINANCE_BASE = '/admin/finanzas';
const BASE = FINANCE_BASE;

export const FINANCE_TABS: ResourceTab[] = [
  { label: 'Resumen', link: BASE, permission: ['invoices.view', 'payments.view'], exact: true },
  { label: 'Facturas', link: `${BASE}/facturas`, permission: 'invoices.view' },
  { label: 'Pagos', link: `${BASE}/pagos`, permission: 'payments.view' },
  { label: 'Cartera', link: `${BASE}/cartera`, permission: 'invoices.create' },
  { label: 'Conceptos', link: `${BASE}/conceptos`, permission: 'invoices.view' },
  { label: 'Tarifas', link: `${BASE}/tarifas`, permission: 'invoices.view' },
  { label: 'Tasas de usura', link: `${BASE}/tasas-usura`, permission: 'invoices.view' },
  { label: 'Gastos', link: `${BASE}/gastos`, permission: 'expenses.view' },
  { label: 'Configuración', link: `${BASE}/configuracion`, permission: 'settings.view' },
];

const n = (v: unknown) => Number(v) || 0;
const money = (v: unknown) => formatMoney(v);

/** Total de una línea: (cantidad × valor − descuento) + IVA. Igual al trigger de la BD. */
export const itemTotal = (it: FormValues) => {
  const net = n(it['quantity'] ?? 1) * n(it['unitPrice']) - n(it['discountAmount']);
  return net + (net * n(it['taxRate'])) / 100;
};

const reasonForm = (hint: string) => [
  {
    title: 'Motivo',
    fields: [{ key: 'reason', label: 'Motivo', type: 'textarea' as const, required: true, minLength: 5, maxLength: 500, full: true, hint }],
  },
];

// ---------------------------------------------------------------- Facturas

/** Facturas (backend: /invoices · invoices.service.js · invoices.validator.js). */
export const INVOICES_RESOURCE: ResourceConfig = {
  endpoint: '/invoices',
  permission: 'invoices',
  icon: 'receipt_long',
  basePath: `${BASE}/facturas`,
  tabs: FINANCE_TABS,
  labels: { singular: 'factura', plural: 'Facturas', withArticle: 'la factura', create: 'Nueva factura' },
  searchPlaceholder: 'Buscar por número de factura',
  emptyMessage: 'Crea facturas una a una o genera la administración del mes para todo el conjunto.',
  exportName: 'facturas',
  defaultSort: { field: 'issueDate', direction: 'desc' },

  columns: [
    { key: 'invoiceNumber', header: 'Número', sortable: true, primary: true },
    { key: 'unit.code', header: 'Inmueble' },
    { key: 'invoiceType', header: 'Tipo', labels: INVOICE_TYPES, hideOnMobile: true },
    { key: 'issueDate', header: 'Emisión', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'dueDate', header: 'Vence', type: 'date', sortable: true },
    { key: 'total', header: 'Total', type: 'money', sortable: true },
    { key: 'balance', header: 'Saldo', type: 'money' },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'invoice' },
  ],
  filters: [
    { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf({ draft: 'Borrador', issued: 'Emitida', partially_paid: 'Abonada', paid: 'Pagada', overdue: 'Vencida', void: 'Anulada', in_agreement: 'En acuerdo de pago', written_off: 'Castigada' }) },
    { key: 'invoiceType', label: 'Tipo', type: 'select', options: optionsOf(INVOICE_TYPES) },
  ],

  form: [
    {
      title: 'Datos de la factura',
      description: 'La factura se crea en borrador: revísala y emítela desde su detalle.',
      fields: [
        { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, required: true },
        { key: 'billedPersonId', label: 'Facturar a', type: 'relation', relation: PERSONS_SOURCE, hint: 'Opcional: propietario o responsable del pago' },
        { key: 'invoiceType', label: 'Tipo', type: 'select', options: optionsOf(INVOICE_TYPES), default: 'administration', required: true },
        { key: 'issueDate', label: 'Fecha de emisión', type: 'date', hint: 'Si la dejas vacía, hoy' },
        { key: 'dueDate', label: 'Fecha de vencimiento', type: 'date', required: true },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
    {
      title: 'Conceptos',
      fields: [
        {
          key: 'items',
          label: 'Ítems',
          type: 'array',
          minItems: 1,
          maxItems: 100,
          addLabel: 'Agregar ítem',
          full: true,
          summary: (items) => `Total: ${money(items.reduce((s, it) => s + itemTotal(it), 0))}`,
          itemFields: [
            { key: 'feeConceptId', label: 'Concepto', type: 'relation', relation: FEE_CONCEPTS_SOURCE },
            { key: 'description', label: 'Descripción', type: 'text', required: true, maxLength: 255 },
            { key: 'quantity', label: 'Cantidad', type: 'decimal', min: 0.001, default: 1, required: true },
            { key: 'unitPrice', label: 'Valor unitario', type: 'decimal', required: true, suffix: '$' },
            { key: 'discountAmount', label: 'Descuento', type: 'decimal', min: 0, default: 0, suffix: '$' },
            { key: 'taxRate', label: 'IVA', type: 'decimal', min: 0, max: 100, default: 0, suffix: '%' },
          ],
        },
      ],
    },
  ],
  editForm: [
    {
      title: 'Datos editables del borrador',
      description: 'Para cambiar los ítems, elimina el borrador y créalo de nuevo.',
      fields: [
        { key: 'billedPersonId', label: 'Facturar a', type: 'relation', relation: PERSONS_SOURCE },
        { key: 'dueDate', label: 'Fecha de vencimiento', type: 'date', required: true },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
  ],
  editable: (r) => r.status === 'draft',
  deletable: (r) => r.status === 'draft',

  title: (r) => `Factura ${r.invoiceNumber}`,
  subtitle: (r) => [r.unit?.code, INVOICE_TYPES[r.invoiceType]].filter(Boolean).join(' · ') || null,
  status: (r) => r.status,
  detail: [
    {
      title: 'Factura',
      fields: [
        { key: 'unit.code', header: 'Inmueble' },
        { key: 'billedPerson.fullName', header: 'Facturada a' },
        { key: 'invoiceType', header: 'Tipo', labels: INVOICE_TYPES },
        { key: 'issueDate', header: 'Emisión', type: 'date' },
        { key: 'dueDate', header: 'Vencimiento', type: 'date' },
        { key: 'notes', header: 'Notas' },
      ],
    },
    {
      title: 'Valores',
      fields: [
        { key: 'subtotal', header: 'Subtotal', type: 'money' },
        { key: 'discountTotal', header: 'Descuentos', type: 'money' },
        { key: 'taxTotal', header: 'IVA', type: 'money' },
        { key: 'total', header: 'Total', type: 'money' },
        { key: 'amountPaid', header: 'Pagado', type: 'money' },
        { key: 'balance', header: 'Saldo', type: 'money' },
      ],
    },
    {
      title: 'Anulación',
      fields: [
        { key: 'voidedAt', header: 'Anulada el', type: 'datetime' },
        { key: 'voidReason', header: 'Motivo' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Ítems',
      rows: (r) => r.invoiceItems,
      columns: [
        { key: 'description', header: 'Descripción' },
        { key: 'quantity', header: 'Cant.', type: 'number' },
        { key: 'unitPrice', header: 'Valor unitario', type: 'money' },
        { key: 'discountAmount', header: 'Descuento', type: 'money' },
        { key: 'taxRate', header: 'IVA', type: 'number', suffix: ' %' },
        { key: 'totalAmount', header: 'Total', type: 'money' },
      ],
      emptyMessage: 'La factura no tiene ítems.',
      footer: (r) => [
        { label: 'Total', value: money(r.total) },
        { label: 'Saldo', value: money(r.balance) },
      ],
    },
  ],

  actions: [
    {
      key: 'issue',
      label: 'Emitir',
      icon: 'send',
      scope: 'row',
      tone: 'primary',
      permission: 'invoices.update',
      visible: (r) => r.status === 'draft',
      confirm: (r) => ({ title: `¿Emitir la factura ${r.invoiceNumber}?`, message: 'Después de emitida ya no se puede editar ni eliminar; solo anular.' }),
      request: (r) => ({ method: 'post', path: `/invoices/${r.id}/issue` }),
      successMessage: () => 'Factura emitida',
    },
    {
      key: 'void',
      label: 'Anular',
      icon: 'block',
      scope: 'row',
      tone: 'danger',
      permission: 'invoices.void',
      visible: (r) => r.status !== 'void' && r.status !== 'draft' && n(r.amountPaid) === 0,
      form: reasonForm('Queda registrado en la factura y en la auditoría.'),
      formTitle: 'Anular factura',
      submitLabel: 'Anular factura',
      request: (r, body) => ({ method: 'post', path: `/invoices/${r.id}/void`, body }),
      successMessage: () => 'Factura anulada',
    },
    {
      key: 'generate-monthly',
      label: 'Generar mes',
      icon: 'auto_awesome',
      scope: 'list',
      permission: 'invoices.create',
      formTitle: 'Generar facturas del mes',
      submitLabel: 'Generar',
      form: [
        {
          title: 'Periodo',
          description: 'Crea una factura por inmueble activo según la tarifa vigente del concepto. Los inmuebles ya facturados en el periodo se omiten.',
          fields: [
            { key: 'year', label: 'Año', type: 'number', required: true, min: 2000, max: 2100, default: new Date().getFullYear() },
            { key: 'month', label: 'Mes', type: 'select', required: true, options: optionsOf(MONTHS), default: String(new Date().getMonth() + 1) },
            { key: 'feeConceptId', label: 'Concepto', type: 'relation', relation: FEE_CONCEPTS_SOURCE, required: true },
            { key: 'dueDate', label: 'Vencimiento', type: 'date', hint: 'Por defecto, el día de vencimiento de la configuración' },
            { key: 'issue', label: 'Emitir de una vez (si no, quedan en borrador para revisar)', type: 'boolean', default: false, full: true },
          ],
        },
      ],
      request: (_r, body) => ({ method: 'post', path: '/invoices/generate-monthly', body: { ...body, month: Number(body['month']) } }),
      result: (res) => ({
        title: 'Facturación generada',
        lines: [
          `Periodo: ${MONTHS[res.period?.month] ?? res.period?.month} de ${res.period?.year}`,
          `Facturas creadas: ${res.created}`,
          `Inmuebles omitidos: ${res.skipped}`,
          `Total facturado: ${money(res.totalBilled)}`,
          `Vencimiento: ${res.dueDate}`,
        ],
        warnings: res.warnings,
      }),
    },
    {
      key: 'interest',
      label: 'Intereses de mora',
      icon: 'percent',
      scope: 'list',
      permission: 'invoices.create',
      formTitle: 'Calcular intereses de mora',
      submitLabel: 'Calcular',
      form: [
        {
          title: 'Liquidación',
          description: 'Liquida la mora de las facturas vencidas con la tasa configurada (máximo la de usura vigente). Primero simula; desmarca la simulación para generar las facturas de intereses.',
          fields: [
            { key: 'asOf', label: 'Liquidar a la fecha', help: 'Fecha hasta la que se calculan los intereses de mora.', type: 'date', hint: 'Por defecto, hoy' },
            { key: 'unitId', label: 'Solo un inmueble', type: 'relation', relation: UNITS_SOURCE },
            { key: 'dueDays', label: 'Días para pagar los intereses', help: 'Plazo que tiene el residente para pagar la factura de intereses que se crea al liquidar la mora.', type: 'number', min: 0, max: 90, default: 10 },
            { key: 'dryRun', label: 'Solo simular (no crea facturas)', type: 'boolean', default: true, full: true },
          ],
        },
      ],
      request: (_r, body) => ({ method: 'post', path: '/interest/calculate', body }),
      result: (res) => ({
        title: res.dryRun ? 'Simulación de intereses' : 'Intereses liquidados',
        lines: [
          `Liquidado a: ${res.asOf}`,
          `Facturas evaluadas: ${res.evaluated}`,
          `Total intereses: ${money(res.totalInterest)}`,
          ...(res.dryRun ? ['No se creó ninguna factura (simulación).'] : [`Facturas de intereses creadas: ${res.invoicesCreated?.length ?? 0}`]),
        ],
        warnings: res.warnings,
        items: (res.items ?? []).map((i: any) => ({ label: `${i.unitCode} · ${i.invoiceNumber}`, value: money(i.interest) })),
      }),
    },
  ],
};

// ---------------------------------------------------------------- Pagos

/** Pagos / recibos de caja (backend: /payments · payments.service.js). No se editan ni eliminan: se rechazan o reversan. */
export const PAYMENTS_RESOURCE: ResourceConfig = {
  endpoint: '/payments',
  permission: 'payments',
  icon: 'payments',
  basePath: `${BASE}/pagos`,
  tabs: FINANCE_TABS,
  labels: { singular: 'pago', plural: 'Pagos', withArticle: 'el pago', create: 'Registrar pago' },
  searchPlaceholder: 'Buscar por recibo o referencia',
  emptyMessage: 'Registra los pagos recibidos; al confirmarlos se imputan a las facturas más antiguas.',
  exportName: 'pagos',
  defaultSort: { field: 'paymentDate', direction: 'desc' },

  columns: [
    { key: 'receiptNumber', header: 'Recibo', sortable: true, primary: true },
    { key: 'unit.code', header: 'Inmueble' },
    { key: 'paymentDate', header: 'Fecha', type: 'date', sortable: true },
    { key: 'paymentMethod', header: 'Medio', labels: PAYMENT_METHODS, hideOnMobile: true },
    { key: 'reference', header: 'Referencia', hideOnMobile: true },
    { key: 'amount', header: 'Valor', type: 'money', sortable: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'payment' },
  ],
  filters: [
    { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf({ pending: 'Por confirmar', confirmed: 'Confirmado', rejected: 'Rechazado', reversed: 'Reversado' }) },
    { key: 'paymentMethod', label: 'Medio', type: 'select', options: optionsOf(PAYMENT_METHODS) },
  ],

  form: [
    {
      title: 'Pago',
      fields: [
        { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, required: true },
        { key: 'personId', label: 'Pagado por', type: 'relation', relation: PERSONS_SOURCE },
        { key: 'paymentDate', label: 'Fecha del pago', type: 'date', hint: 'Si la dejas vacía, hoy' },
        { key: 'amount', label: 'Valor', type: 'decimal', required: true, min: 1, suffix: '$' },
        { key: 'paymentMethod', label: 'Medio de pago', type: 'select', options: optionsOf(PAYMENT_METHODS), default: 'bank_transfer', required: true },
        { key: 'reference', label: 'Referencia / comprobante', type: 'text', maxLength: 100 },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
        {
          key: 'autoConfirm',
          label: 'Confirmar e imputar de una vez (recibo de caja)',
          type: 'boolean',
          default: false,
          full: true,
          permission: 'payments.confirm',
          hint: 'Se aplica a las facturas abiertas más antiguas; el excedente queda como saldo a favor.',
        },
      ],
    },
  ],
  editable: false,
  deletable: false,

  title: (r) => `Recibo ${r.receiptNumber}`,
  subtitle: (r) => [r.unit?.code, money(r.amount)].filter(Boolean).join(' · '),
  status: (r) => r.status,
  detail: [
    {
      title: 'Pago',
      fields: [
        { key: 'unit.code', header: 'Inmueble' },
        { key: 'paymentDate', header: 'Fecha', type: 'date' },
        { key: 'amount', header: 'Valor', type: 'money' },
        { key: 'paymentMethod', header: 'Medio', labels: PAYMENT_METHODS },
        { key: 'reference', header: 'Referencia' },
        { key: 'notes', header: 'Notas' },
      ],
    },
    {
      title: 'Seguimiento',
      fields: [
        { key: 'createdAt', header: 'Registrado', type: 'datetime' },
        { key: 'confirmedAt', header: 'Confirmado', type: 'datetime' },
        { key: 'rejectedReason', header: 'Motivo de rechazo' },
        { key: 'reversedAt', header: 'Reversado', type: 'datetime' },
        { key: 'reversalReason', header: 'Motivo de reverso' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Imputación a facturas',
      rows: (r) => r.paymentAllocations,
      columns: [
        { key: 'invoice', header: 'Factura', value: () => 'Ver factura', link: (a: any) => [`${BASE}/facturas`, a.invoiceId] },
        { key: 'allocationType', header: 'Tipo', labels: { principal: 'Capital', interest: 'Intereses', other: 'Otro' } },
        { key: 'appliedAt', header: 'Aplicado', type: 'datetime' },
        { key: 'amount', header: 'Valor', type: 'money' },
      ],
      emptyMessage: 'El pago aún no se ha imputado a ninguna factura.',
      footer: (r) => {
        const applied = (r.paymentAllocations ?? []).reduce((s: number, a: any) => s + n(a.amount), 0);
        return r.status === 'confirmed'
          ? [{ label: 'Imputado', value: money(applied) }, { label: 'Saldo a favor', value: money(n(r.amount) - applied) }]
          : [];
      },
    },
  ],

  actions: [
    {
      key: 'confirm',
      label: 'Confirmar',
      icon: 'check_circle',
      scope: 'row',
      tone: 'primary',
      permission: 'payments.confirm',
      visible: (r) => r.status === 'pending',
      confirm: (r) => ({
        title: `¿Confirmar el recibo ${r.receiptNumber}?`,
        message: `Se imputarán ${money(r.amount)} a las facturas abiertas más antiguas del inmueble. El excedente queda como saldo a favor.`,
      }),
      request: (r) => ({ method: 'post', path: `/payments/${r.id}/confirm`, body: {} }),
      successMessage: (res) =>
        n(res?.unappliedAmount) > 0 ? `Pago confirmado. Quedó un saldo a favor de ${money(res.unappliedAmount)}` : 'Pago confirmado e imputado',
    },
    {
      key: 'reject',
      label: 'Rechazar',
      icon: 'cancel',
      scope: 'row',
      tone: 'danger',
      permission: 'payments.confirm',
      visible: (r) => r.status === 'pending',
      form: reasonForm('Ej. el dinero no llegó a la cuenta del conjunto.'),
      formTitle: 'Rechazar pago',
      submitLabel: 'Rechazar pago',
      request: (r, body) => ({ method: 'post', path: `/payments/${r.id}/reject`, body }),
      successMessage: () => 'Pago rechazado',
    },
    {
      key: 'reverse',
      label: 'Reversar',
      icon: 'undo',
      scope: 'row',
      tone: 'danger',
      permission: 'payments.reverse',
      visible: (r) => r.status === 'confirmed',
      form: reasonForm('Las facturas que pagó vuelven a quedar con saldo.'),
      formTitle: 'Reversar pago',
      submitLabel: 'Reversar pago',
      request: (r, body) => ({ method: 'post', path: `/payments/${r.id}/reverse`, body }),
      successMessage: () => 'Pago reversado',
    },
  ],
};

// ---------------------------------------------------------------- Conceptos de cobro

/** Conceptos de cobro (backend: /fee-concepts · permiso del módulo invoices). */
export const FEE_CONCEPTS_RESOURCE: ResourceConfig = {
  endpoint: '/fee-concepts',
  permission: 'invoices',
  icon: 'sell',
  basePath: `${BASE}/conceptos`,
  tabs: FINANCE_TABS,
  labels: { singular: 'concepto de cobro', plural: 'Conceptos de cobro', withArticle: 'el concepto', create: 'Nuevo concepto' },
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Define qué se cobra (administración, parqueadero, multas…) y cómo se calcula.',
  exportName: 'conceptos-de-cobro',
  defaultSort: { field: 'sortOrder', direction: 'asc' },

  columns: [
    { key: 'code', header: 'Código', sortable: true, primary: true },
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'conceptType', header: 'Tipo', labels: FEE_CONCEPT_TYPES, hideOnMobile: true },
    { key: 'calculationMethod', header: 'Cálculo', labels: CALCULATION_METHODS, hideOnMobile: true },
    { key: 'defaultAmount', header: 'Valor base', type: 'money' },
    { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [
    { key: 'conceptType', label: 'Tipo', type: 'select', options: optionsOf(FEE_CONCEPT_TYPES) },
    { key: 'calculationMethod', label: 'Cálculo', type: 'select', options: optionsOf(CALCULATION_METHODS) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Concepto',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. ADM', hint: 'Se guarda en mayúsculas' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150, placeholder: 'Ej. Cuota de administración' },
        { key: 'conceptType', label: 'Tipo', type: 'select', options: optionsOf(FEE_CONCEPT_TYPES), required: true, default: 'ordinary_admin' },
        {
          key: 'calculationMethod',
          label: 'Método de cálculo',
          type: 'select',
          options: optionsOf(CALCULATION_METHODS),
          default: 'fixed',
          hint: 'El valor por inmueble se define en las tarifas',
        },
        { key: 'defaultAmount', label: 'Valor base', type: 'decimal', min: 0, suffix: '$', hint: 'Sugerido al facturar manualmente' },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
    {
      title: 'Reglas',
      fields: [
        { key: 'isRecurring', label: 'Se cobra cada mes', help: 'Actívalo para cobros que se repiten (administración, parqueadero). Déjalo apagado para cobros de una sola vez (multas, cuotas extraordinarias).', type: 'boolean', default: false },
        { key: 'accruesInterest', label: 'Genera interés de mora', help: 'Si está activo, cuando una factura de este concepto se vence sin pagarse, se le calculan intereses de mora.', type: 'boolean', default: true },
        { key: 'isTaxable', label: 'Grava IVA', help: 'Normalmente la cuota de administración no lleva IVA. Actívalo solo para cobros que sí lo llevan; si tienes dudas, consulta con el contador del conjunto.', type: 'boolean', default: false },
        { key: 'taxRate', label: 'Tarifa de IVA', type: 'decimal', min: 0, max: 100, suffix: '%', default: 0, visibleWhen: (v) => !!v['isTaxable'] },
        { key: 'paymentPriority', label: 'Prioridad de imputación', help: 'Cuando alguien paga menos de lo que debe, el dinero se aplica primero a los conceptos con número menor. Por ejemplo: 10 para intereses, 20 para administración y 100 para multas.', type: 'number', min: 1, max: 1000, default: 100, hint: 'Menor número = se paga primero' },
        { key: 'sortOrder', label: 'Orden en listados', type: 'number', default: 0 },
        { key: 'isActive', label: 'Concepto activo', type: 'boolean', default: true },
      ],
    },
  ],

  title: (r) => r.name,
  subtitle: (r) => [r.code, FEE_CONCEPT_TYPES[r.conceptType]].filter(Boolean).join(' · '),
  status: activeStatus,
  detail: [
    {
      title: 'Concepto',
      fields: [
        { key: 'code', header: 'Código' },
        { key: 'conceptType', header: 'Tipo', labels: FEE_CONCEPT_TYPES },
        { key: 'calculationMethod', header: 'Método de cálculo', labels: CALCULATION_METHODS },
        { key: 'defaultAmount', header: 'Valor base', type: 'money' },
        { key: 'description', header: 'Descripción' },
      ],
    },
    {
      title: 'Reglas',
      fields: [
        { key: 'isRecurring', header: 'Mensual', type: 'boolean' },
        { key: 'accruesInterest', header: 'Genera mora', type: 'boolean' },
        { key: 'isTaxable', header: 'Grava IVA', type: 'boolean' },
        { key: 'taxRate', header: 'IVA', type: 'number', suffix: ' %' },
        { key: 'paymentPriority', header: 'Prioridad de imputación', type: 'number' },
      ],
    },
  ],
};

// ---------------------------------------------------------------- Tarifas

const amountHint: Record<string, string> = {
  amount: 'Para conceptos de valor fijo: lo que paga cada inmueble',
  totalAmount: 'Para conceptos por coeficiente: presupuesto mensual total a repartir',
  amountPerM2: 'Para conceptos por área: valor por m² de área privada',
};

/** Tarifas por vigencia (backend: /fee-schedules · permiso invoices). */
export const FEE_SCHEDULES_RESOURCE: ResourceConfig = {
  endpoint: '/fee-schedules',
  permission: 'invoices',
  icon: 'price_change',
  basePath: `${BASE}/tarifas`,
  tabs: FINANCE_TABS,
  labels: { singular: 'tarifa', plural: 'Tarifas', withArticle: 'la tarifa', create: 'Nueva tarifa' },
  searchPlaceholder: 'Buscar por nombre',
  emptyMessage: 'Las tarifas definen cuánto se cobra de cada concepto y desde cuándo. Sin tarifa vigente no se puede generar la facturación del mes.',
  exportName: 'tarifas',
  defaultSort: { field: 'validFrom', direction: 'desc' },

  columns: [
    { key: 'name', header: 'Nombre', sortable: true, primary: true },
    { key: 'feeConcept.name', header: 'Concepto' },
    { key: 'validFrom', header: 'Desde', type: 'date', sortable: true },
    { key: 'validTo', header: 'Hasta', type: 'date' },
    { key: 'unitKind', header: 'Aplica a', labels: UNIT_KINDS, value: (r: any) => r.unitKind ?? null, hideOnMobile: true },
    {
      key: 'value',
      header: 'Valor',
      value: (r: any) =>
        r.feeConcept?.calculationMethod === 'by_coefficient' ? `${money(r.totalAmount)} total`
          : r.feeConcept?.calculationMethod === 'by_area' ? `${money(r.amountPerM2)} / m²`
          : money(r.amount),
    },
  ],
  filters: [
    { key: 'feeConceptId', label: 'Concepto', type: 'relation', relation: FEE_CONCEPTS_SOURCE },
    { key: 'unitKind', label: 'Tipo de inmueble', type: 'select', options: optionsOf(UNIT_KINDS) },
    { key: 'buildingId', label: 'Torre', type: 'relation', relation: BUILDINGS_SOURCE },
  ],

  form: [
    {
      title: 'Tarifa',
      fields: [
        { key: 'feeConceptId', label: 'Concepto', type: 'relation', relation: FEE_CONCEPTS_SOURCE, required: true },
        { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150, placeholder: 'Ej. Administración 2027' },
        { key: 'validFrom', label: 'Vigente desde', type: 'date', required: true },
        { key: 'validTo', label: 'Vigente hasta', type: 'date', hint: 'Vacío = sin fecha de fin' },
      ],
    },
    {
      title: 'Valor',
      description: 'Diligencia el valor que corresponde al método de cálculo del concepto.',
      fields: [
        { key: 'amount', label: 'Valor por inmueble', type: 'decimal', min: 0, suffix: '$', hint: amountHint['amount'] },
        { key: 'totalAmount', label: 'Presupuesto total', type: 'decimal', min: 0, suffix: '$', hint: amountHint['totalAmount'] },
        { key: 'amountPerM2', label: 'Valor por m²', type: 'decimal', min: 0, suffix: '$', hint: amountHint['amountPerM2'] },
        { key: 'installmentsCount', label: 'Número de cuotas', help: 'En cuántas cuotas mensuales se divide el cobro, por ejemplo una cuota extraordinaria aprobada por la asamblea para pagar en 6 meses.', type: 'number', min: 1, max: 120, hint: 'Solo para cuotas extraordinarias diferidas' },
      ],
    },
    {
      title: 'Alcance',
      description: 'Déjalo vacío para aplicar a todos los inmuebles activos.',
      fields: [
        { key: 'unitKind', label: 'Solo tipo de inmueble', type: 'select', options: optionsOf(UNIT_KINDS) },
        { key: 'buildingId', label: 'Solo torre / bloque', type: 'relation', relation: BUILDINGS_SOURCE },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
  ],

  title: (r) => r.name,
  subtitle: (r) => `Vigente desde ${r.validFrom}${r.validTo ? ` hasta ${r.validTo}` : ''}`,
  detail: [
    {
      title: 'Vigencia y alcance',
      fields: [
        { key: 'validFrom', header: 'Desde', type: 'date' },
        { key: 'validTo', header: 'Hasta', type: 'date' },
        { key: 'unitKind', header: 'Tipo de inmueble', labels: UNIT_KINDS },
        { key: 'installmentsCount', header: 'Cuotas', type: 'number' },
        { key: 'notes', header: 'Notas' },
      ],
    },
    {
      title: 'Valor',
      fields: [
        { key: 'amount', header: 'Valor por inmueble', type: 'money' },
        { key: 'totalAmount', header: 'Presupuesto total', type: 'money' },
        { key: 'amountPerM2', header: 'Valor por m²', type: 'money' },
      ],
    },
  ],
  actions: [
    {
      key: 'preview',
      label: 'Vista previa',
      icon: 'visibility',
      scope: 'row',
      permission: 'invoices.view',
      writes: false,
      request: (r) => ({ method: 'get', path: `/fee-schedules/${r.id}/preview` }),
      result: (res) => ({
        title: 'Vista previa de la tarifa',
        lines: [
          `Inmuebles: ${res.totals?.units ?? 0}`,
          `Total mensual facturado: ${money(res.totals?.monthlyBilled)}`,
          ...(res.totals?.expectedTotal != null ? [`Presupuesto esperado: ${money(res.totals.expectedTotal)}`] : []),
          ...(res.totals?.coefficientSum != null ? [`Suma de coeficientes: ${formatNumber(res.totals.coefficientSum, 4)} %`] : []),
        ],
        warnings: res.warnings,
        items: (res.items ?? []).map((i: any) => ({ label: i.code, value: money(i.amount) })),
      }),
    },
  ],
};

// ---------------------------------------------------------------- Cartera (reporte)

/** Cartera por inmueble (backend: GET /finance/receivables · vista v_unit_receivables). Solo lectura. */
export const RECEIVABLES_RESOURCE: ResourceConfig = {
  endpoint: '/finance/receivables',
  permission: 'invoices',
  permissions: { view: 'invoices.create' },
  icon: 'account_balance_wallet',
  basePath: `${BASE}/cartera`,
  tabs: FINANCE_TABS,
  labels: { singular: 'cartera', plural: 'Cartera', withArticle: 'la cartera', create: '' },
  searchable: false,
  creatable: false,
  editable: false,
  deletable: false,
  emptyMessage: 'Ningún inmueble tiene saldo pendiente.',
  exportName: 'cartera',
  rowLink: (r) => [`${BASE}/estado-cuenta`, r.unit_id],

  columns: [
    { key: 'unit_code', header: 'Inmueble', primary: true },
    { key: 'open_invoices', header: 'Facturas', type: 'number', hideOnMobile: true },
    { key: 'current_balance', header: 'Por vencer', type: 'money', hideOnMobile: true },
    { key: 'overdue_1_30', header: '1–30 días', type: 'money', hideOnMobile: true },
    { key: 'overdue_31_60', header: '31–60 días', type: 'money', hideOnMobile: true },
    { key: 'overdue_61_90', header: '61–90 días', type: 'money', hideOnMobile: true },
    { key: 'overdue_over_90', header: '+90 días', type: 'money', hideOnMobile: true },
    { key: 'overdue_balance', header: 'Vencido', type: 'money' },
    { key: 'total_balance', header: 'Saldo total', type: 'money' },
  ],
  filters: [
    {
      key: 'minOverdue',
      label: 'Mora',
      type: 'select',
      options: [
        { value: 1, label: 'Con saldo vencido' },
        { value: 500000, label: 'Vencido ≥ $500.000' },
        { value: 1000000, label: 'Vencido ≥ $1.000.000' },
      ],
    },
  ],

  form: [],
  title: (r) => r.unit_code,
};

// ---------------------------------------------------------------- Tasas de usura

/** Tasas de usura certificadas (backend: /usury-rates). Catálogo de plataforma: solo el superadmin escribe. */
export const USURY_RATES_RESOURCE: ResourceConfig = {
  endpoint: '/usury-rates',
  permission: 'invoices',
  permissions: { view: 'invoices.view', create: 'platform.manage', update: 'platform.manage', delete: 'platform.manage' },
  icon: 'trending_up',
  basePath: `${BASE}/tasas-usura`,
  tabs: FINANCE_TABS,
  labels: { singular: 'tasa de usura', plural: 'Tasas de usura', withArticle: 'la tasa', create: 'Nueva tasa' },
  searchable: false,
  // El backend no expone GET /:id: se gestiona desde el listado.
  rowLink: null,
  editable: false,
  emptyMessage: 'Aún no hay tasas registradas. Sin tasa vigente no se pueden liquidar intereses de mora.',
  exportName: 'tasas-de-usura',
  defaultSort: { field: 'validFrom', direction: 'desc' },

  columns: [
    { key: 'validFrom', header: 'Desde', type: 'date', sortable: true, primary: true },
    { key: 'validTo', header: 'Hasta', type: 'date' },
    { key: 'annualEffectiveRate', header: 'Tasa E.A.', type: 'number', suffix: ' %' },
    { key: 'rateType', header: 'Modalidad', labels: { consumer_ordinary: 'Consumo y ordinario' }, hideOnMobile: true },
    { key: 'resolution', header: 'Resolución', hideOnMobile: true },
  ],

  form: [
    {
      title: 'Tasa certificada (Superfinanciera)',
      fields: [
        { key: 'validFrom', label: 'Vigente desde', type: 'date', required: true },
        { key: 'validTo', label: 'Vigente hasta', type: 'date', required: true },
        { key: 'annualEffectiveRate', label: 'Tasa de usura E.A.', help: 'Tasa máxima de interés que permite la ley (1,5 veces el interés bancario corriente). La certifica la Superintendencia Financiera cada mes y con ella se calculan los intereses de mora (Ley 675 de 2001, art. 30). Actualízala cuando cambie.', type: 'decimal', required: true, min: 0.0001, max: 999, suffix: '%' },
        { key: 'resolution', label: 'Resolución', help: 'Número de la resolución de facturación de la DIAN, solo si el conjunto está obligado a facturar electrónicamente. Si no lo está, déjalo vacío.', type: 'text', maxLength: 100, placeholder: 'Ej. Res. 1234 de 2026' },
      ],
    },
  ],
  title: (r) => `${r.annualEffectiveRate} % E.A.`,
};

// ---------------------------------------------------------------- Configuración de facturación

/** Configuración de facturación (backend: GET/PATCH /billing-settings · settings.view / settings.update). */
export const BILLING_SETTINGS: SettingsConfig = {
  endpoint: '/billing-settings',
  title: 'Configuración de facturación',
  subtitle: 'Fechas, intereses de mora, descuentos y textos de las facturas',
  updatePermission: 'settings.update',
  tabs: FINANCE_TABS,
  sections: [
    {
      title: 'Fechas',
      fields: [
        { key: 'billingDay', label: 'Día de facturación', type: 'number', min: 1, max: 28, required: true, hint: 'Entre 1 y 28' },
        { key: 'dueDay', label: 'Día de vencimiento', type: 'number', min: 1, max: 31, required: true, hint: 'En meses más cortos se usa el último día' },
        { key: 'graceDays', label: 'Días de gracia', type: 'number', min: 0, max: 90, hint: 'La mora empieza al día siguiente del vencimiento más la gracia' },
      ],
    },
    {
      title: 'Intereses de mora',
      description: 'El interés nunca supera la tasa de usura vigente y no se capitaliza (Ley 675 de 2001, art. 30).',
      fields: [
        { key: 'interestEnabled', label: 'Cobrar intereses de mora', type: 'boolean', full: true },
        {
          key: 'interestRateType',
          label: 'Tasa',
          type: 'select',
          options: [
            { value: 'usury_max', label: 'Máxima legal (tasa de usura)' },
            { value: 'fixed_annual', label: 'Fija efectiva anual' },
            { value: 'fixed_monthly', label: 'Fija mensual' },
          ],
          visibleWhen: (v) => !!v['interestEnabled'],
        },
        {
          key: 'interestRate',
          label: 'Valor de la tasa',
          type: 'decimal',
          min: 0.0001,
          max: 1000,
          suffix: '%',
          visibleWhen: (v) => !!v['interestEnabled'] && !!v['interestRateType'] && v['interestRateType'] !== 'usury_max',
          requiredWhen: (v) => !!v['interestEnabled'] && !!v['interestRateType'] && v['interestRateType'] !== 'usury_max',
        },
      ],
    },
    {
      title: 'Pagos',
      fields: [
        { key: 'allowPartialPayments', label: 'Aceptar abonos parciales', help: 'Si está activo, se puede pagar solo una parte de la factura (un abono) y el resto queda pendiente.', type: 'boolean' },
        { key: 'earlyPaymentDiscountPct', label: 'Descuento por pronto pago', help: 'Porcentaje que se descuenta a quien paga antes del día límite que defines en "Días para el pronto pago". Déjalo vacío si el conjunto no da este descuento.', type: 'decimal', min: 0, max: 100, suffix: '%' },
        { key: 'earlyPaymentDays', label: 'Días para el pronto pago', type: 'number', min: 0, max: 31, hint: 'Desde el día de facturación' },
        { key: 'paymentInstructions', label: 'Instrucciones de pago', type: 'textarea', maxLength: 4000, full: true, hint: 'Cuentas, convenios y canales de pago que verán los residentes' },
      ],
    },
    {
      title: 'Facturas y recibos',
      fields: [
        { key: 'invoicePrefix', label: 'Prefijo de facturas', help: 'Letras que van antes del número de cada factura, por ejemplo FAC-0001. Si el conjunto factura electrónicamente, debe coincidir con el prefijo autorizado por la DIAN.', type: 'text', maxLength: 10, placeholder: 'Ej. FAC' },
        { key: 'receiptPrefix', label: 'Prefijo de recibos', help: 'Letras que van antes del número de cada recibo de pago, por ejemplo RC-0001.', type: 'text', maxLength: 10, placeholder: 'Ej. RC' },
        { key: 'autoGenerateInvoices', label: 'Generar la facturación del mes automáticamente', type: 'boolean' },
        { key: 'autoSendInvoices', label: 'Enviar las facturas por correo al emitirlas', type: 'boolean' },
        { key: 'invoiceFooter', label: 'Pie de página de la factura', type: 'textarea', maxLength: 2000, full: true },
      ],
    },
  ],
};
