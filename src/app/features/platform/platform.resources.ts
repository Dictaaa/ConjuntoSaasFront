import { ACTIVE_FILTER, FieldDef, RelationSource, ResourceAction, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { planUsageRows } from '../../shared/models/plan-usage';
import { DOCUMENT_TYPES, activeStatus } from '../../shared/catalogs/labels';
import { formatMoney } from '../../shared/format/format';
import { PlanFeaturesPanelComponent } from './components/plan-features-panel/plan-features-panel.component';
import { PlatformAdminsPanelComponent } from './components/platform-admins-panel/platform-admins-panel.component';

/**
 * Consola de la plataforma (backend: /platform/* · modules/platform): empresas administradoras, sus conjuntos, planes,
 * suscripciones y usuarios de todo el SaaS. Solo superadministradores (platformGuard); el backend usa platformOnly.
 * Los permisos 'platform.*' de estas configuraciones siempre se cumplen para un superadministrador.
 */
/** Estado del consumo de cada recurso del plan. */
const USAGE_STATES: Record<string, string> = { success: 'Holgado', warning: 'Cerca del límite', danger: 'Al límite', neutral: 'Sin límite' };

export const PLATFORM_BASE = '/platform';
export const COMPANIES_BASE = `${PLATFORM_BASE}/empresas`;
export const COMPLEXES_BASE = `${PLATFORM_BASE}/conjuntos`;
export const SUBSCRIPTIONS_BASE = `${PLATFORM_BASE}/suscripciones`;
export const PLANS_BASE = `${PLATFORM_BASE}/planes`;
export const PLATFORM_USERS_BASE = `${PLATFORM_BASE}/usuarios`;

export const TENANT_STATUSES: Record<string, string> = { onboarding: 'En vinculación', active: 'Activo', inactive: 'Inactivo', suspended: 'Suspendido' };
export const SUBSCRIPTION_STATUSES: Record<string, string> = {
  trialing: 'En prueba', active: 'Activa', past_due: 'En mora', suspended: 'Suspendida', canceled: 'Cancelada', expired: 'Vencida',
};
export const BILLING_CYCLES: Record<string, string> = { monthly: 'Mensual', quarterly: 'Trimestral', semiannual: 'Semestral', annual: 'Anual' };
export const COMPLEX_TYPES: Record<string, string> = { residential: 'Residencial', mixed: 'Mixto', commercial: 'Comercial' };
export const PLATFORM_USER_STATUSES: Record<string, string> = { pending: 'Sin activar', active: 'Activo', blocked: 'Bloqueado', disabled: 'Deshabilitado' };
export const LIVE_SUBSCRIPTION = ['trialing', 'active', 'past_due'];

const money = (v: unknown) => formatMoney(v);
const blank = (v: unknown) => v === '' || v === undefined || v === null;
/** Límite de un plan: vacío = ilimitado. */
export const limitLabel = (v: unknown) => (blank(v) ? 'Ilimitado' : String(v));
/** NIT con dígito de verificación. */
export const taxIdLabel = (r: { taxIdType?: string | null; taxId?: string | null; taxIdDv?: string | null }) =>
  r.taxId ? `${r.taxIdType && r.taxIdType !== 'NIT' ? `${DOCUMENT_TYPES[r.taxIdType] ?? r.taxIdType} ` : 'NIT '}${r.taxId}${r.taxIdDv ? `-${r.taxIdDv}` : ''}` : null;
const userName = (u: any) => [u?.firstName, u?.lastName].filter(Boolean).join(' ') || u?.email;

/** Quita del cuerpo las claves vacías que el backend no acepta como null (ej. planId al crear sin plan). */
const dropEmpty = (b: Record<string, unknown>, keys: string[]) => {
  const out = { ...b };
  for (const k of keys) if (blank(out[k])) delete out[k];
  return out;
};

export const SUBSCRIPTION_TABS: ResourceTab[] = [
  { label: 'Suscripciones', link: SUBSCRIPTIONS_BASE, exact: true },
  { label: 'Planes', link: PLANS_BASE },
];

// ------------------------------------------------------------------------------------------------
// Fuentes de relación
// ------------------------------------------------------------------------------------------------

export const PLATFORM_COMPANIES_SOURCE: RelationSource = {
  endpoint: '/platform/companies',
  label: (c) => c.displayName ?? c.tradeName ?? c.legalName,
  description: (c) => taxIdLabel(c),
  mode: 'search',
};

export const PLATFORM_PLANS_SOURCE: RelationSource = {
  endpoint: '/platform/plans',
  label: (p) => p.name,
  description: (p) => `${money(p.priceMonthly)} al mes`,
  params: { isActive: true },
  mode: 'select',
};

// ------------------------------------------------------------------------------------------------
// Piezas comunes
// ------------------------------------------------------------------------------------------------

const slugField = (hint: string): FieldDef => ({
  key: 'slug', label: 'Identificador', type: 'text', required: true, minLength: 3, maxLength: 60, pattern: /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/,
  hint, messages: { pattern: 'Solo minúsculas, números y guiones' },
});

const adminFields: FieldDef[] = [
  { key: 'email', label: 'Correo', type: 'email', required: true, maxLength: 200, full: true, hint: 'Si no tiene cuenta, recibe un enlace para crear su contraseña' },
  { key: 'firstName', label: 'Nombre', type: 'text', required: true, maxLength: 100 },
  { key: 'lastName', label: 'Apellidos', type: 'text', maxLength: 100 },
];

/** Invitar administrador de la empresa o del conjunto (POST <endpoint>/:id/admins). */
const inviteAdminAction = (endpoint: string, place: string): ResourceAction => ({
  key: 'invite-admin', label: 'Invitar administrador', icon: 'person_add', scope: 'row', permission: 'platform.update',
  formTitle: `Invitar administrador ${place}`, submitLabel: 'Invitar',
  form: [{ title: 'Administrador', fields: adminFields }],
  request: (r, b) => ({ method: 'post', path: `${endpoint}/${r.id}/admins`, body: { email: b['email'], firstName: b['firstName'], lastName: blank(b['lastName']) ? null : b['lastName'] } }),
  successMessage: (res) => (res?.invitationSent ? 'Invitación enviada: el enlace para crear la contraseña vence en 7 días' : 'Acceso otorgado: ya puede entrar con su cuenta'),
});

/** Cambiar el estado de una empresa o un conjunto (PATCH con status). */
const tenantStatusAction = (endpoint: string, what: string): ResourceAction => ({
  key: 'status', label: 'Cambiar estado', icon: 'toggle_on', scope: 'row', permission: 'platform.update',
  formTitle: `Estado ${what}`, submitLabel: 'Guardar',
  form: [{
    title: 'Estado',
    description: 'Inactivo o suspendido: sus usuarios dejan de poder entrar (los superadministradores sí pueden).',
    fields: [{ key: 'status', label: 'Estado', type: 'select', required: true, options: optionsOf(TENANT_STATUSES) }],
  }],
  initial: (r) => ({ status: r.status }),
  request: (r, b) => ({ method: 'patch', path: `${endpoint}/${r.id}`, body: { status: b['status'] } }),
  successMessage: () => 'Estado actualizado',
});

const contactFields: FieldDef[] = [
  { key: 'email', label: 'Correo', type: 'email', maxLength: 200 },
  { key: 'phone', label: 'Teléfono', type: 'tel', maxLength: 30 },
  { key: 'address', label: 'Dirección', type: 'text', maxLength: 500, full: true },
  { key: 'website', label: 'Sitio web', type: 'text', maxLength: 200 },
];

// ------------------------------------------------------------------------------------------------
// Empresas administradoras (/platform/companies)
// ------------------------------------------------------------------------------------------------

export const COMPANIES_RESOURCE: ResourceConfig = {
  endpoint: '/platform/companies',
  permission: 'platform',
  icon: 'business',
  basePath: COMPANIES_BASE,
  labels: { singular: 'empresa', plural: 'Empresas', withArticle: 'la empresa', create: 'Nueva empresa' },
  searchPlaceholder: 'Buscar por nombre, NIT, identificador o correo',
  emptyMessage: 'Registra las empresas administradoras que contratan la plataforma.',
  exportName: 'empresas',
  defaultSort: { field: 'createdAt', direction: 'desc' },

  columns: [
    { key: 'displayName', header: 'Empresa', primary: true, sortable: true, sortField: 'legalName' },
    { key: 'taxId', header: 'Identificación', value: taxIdLabel, hideOnMobile: true },
    { key: 'complexCount', header: 'Conjuntos', type: 'number', sortable: true, align: 'end' },
    { key: 'subscription.planName', header: 'Plan', value: (c) => c.subscription?.planName ?? 'Sin plan', hideOnMobile: true },
    // Lo que paga la empresa al mes (precio de su suscripción con descuento y según su ciclo de cobro)
    { key: 'subscription.monthlyValue', header: 'Valor mensual', type: 'money', sortable: true, sortField: 'monthlyValue', align: 'end', hideOnMobile: true },
    { key: 'subscription.status', header: 'Suscripción', type: 'status', statusDomain: 'sub' },
    { key: 'status', header: 'Estado', type: 'status', sortable: true },
  ],
  filters: [{ key: 'status', label: 'Estado', type: 'select', options: optionsOf(TENANT_STATUSES) }],

  form: [
    {
      title: 'Empresa',
      fields: [
        { key: 'legalName', label: 'Razón social', type: 'text', required: true, minLength: 2, maxLength: 200 },
        { key: 'tradeName', label: 'Nombre comercial', type: 'text', maxLength: 200 },
        { key: 'taxIdType', label: 'Tipo de documento', type: 'select', required: true, default: 'NIT', options: optionsOf(DOCUMENT_TYPES) },
        { key: 'taxId', label: 'Número', type: 'text', required: true, minLength: 3, maxLength: 30 },
        { key: 'taxIdDv', label: 'Dígito de verificación', help: 'El último número del NIT, el que va después del guion (en 900123456-7 es el 7).', type: 'text', maxLength: 1, pattern: /^\d$/, messages: { pattern: 'Un dígito' } },
        slugField('Para direcciones y subdominios (ej. administraciones-abc)'),
      ],
    },
    { title: 'Contacto', fields: contactFields },
    {
      title: 'Representante legal',
      fields: [
        { key: 'legalRepresentativeName', label: 'Nombre', type: 'text', maxLength: 200 },
        { key: 'legalRepresentativeDocument', label: 'Documento', type: 'text', maxLength: 30 },
      ],
    },
    {
      title: 'Plan',
      description: 'Con un plan, la empresa empieza en periodo de prueba con los días que tenga el plan.',
      fields: [{ key: 'planId', label: 'Plan inicial', type: 'relation', relation: PLATFORM_PLANS_SOURCE, createOnly: true }],
    },
  ],
  toPayload: (b, mode) => (mode === 'create' ? dropEmpty(b, ['planId']) : dropEmpty(b, ['planId', 'taxIdType'])),
  deletable: false,

  title: (c) => c.displayName ?? c.legalName,
  subtitle: (c) => [taxIdLabel(c), c.currentSubscription?.plan?.name].filter(Boolean).join(' · '),
  status: (c) => c.status,
  detail: [
    {
      title: 'Empresa',
      fields: [
        { key: 'legalName', header: 'Razón social' },
        { key: 'tradeName', header: 'Nombre comercial' },
        { key: 'taxId', header: 'Identificación', value: taxIdLabel },
        { key: 'slug', header: 'Identificador' },
        { key: 'legalRepresentativeName', header: 'Representante legal', value: (c) => [c.legalRepresentativeName, c.legalRepresentativeDocument].filter(Boolean).join(' · ') || null },
        { key: 'onboardingCompletedAt', header: 'Vinculada', type: 'date' },
      ],
    },
    {
      title: 'Contacto',
      fields: [
        { key: 'email', header: 'Correo' },
        { key: 'phone', header: 'Teléfono' },
        { key: 'address', header: 'Dirección' },
        { key: 'website', header: 'Sitio web' },
      ],
    },
    {
      title: 'Suscripción actual',
      fields: [
        { key: 'currentSubscription.plan.name', header: 'Plan' },
        { key: 'currentSubscription.status', header: 'Estado', type: 'status', statusDomain: 'sub' },
        { key: 'currentSubscription.monthlyValue', header: 'Valor mensual', type: 'money' },
        { key: 'currentSubscription.currentPeriodEnd', header: 'Periodo hasta', type: 'date' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Consumo del plan',
      rows: (c) => planUsageRows(c.usage),
      emptyMessage: 'Sin datos de consumo.',
      columns: [
        { key: 'label', header: 'Recurso' },
        { key: 'used', header: 'Usado' },
        { key: 'limit', header: 'Límite del plan' },
        { key: 'tone', header: 'Estado', labels: USAGE_STATES },
      ],
    },
    {
      title: 'Conjuntos',
      rows: (c) => c.complexes,
      emptyMessage: 'Aún no tiene conjuntos.',
      columns: [
        { key: 'name', header: 'Conjunto', link: (x: any) => [COMPLEXES_BASE, x.id] },
        { key: 'complexType', header: 'Tipo', labels: COMPLEX_TYPES },
        { key: 'unitCount', header: 'Inmuebles', type: 'number' },
        { key: 'status', header: 'Estado', type: 'status' },
      ],
    },
    {
      title: 'Historial de suscripciones',
      rows: (c) => c.subscriptions,
      emptyMessage: 'Sin suscripciones.',
      columns: [
        { key: 'plan.name', header: 'Plan', link: (s: any) => [SUBSCRIPTIONS_BASE, s.id] },
        { key: 'billingCycle', header: 'Ciclo', labels: BILLING_CYCLES },
        { key: 'monthlyValue', header: 'Mensual', type: 'money' },
        { key: 'createdAt', header: 'Desde', type: 'date' },
        { key: 'status', header: 'Estado', type: 'status', statusDomain: 'sub' },
      ],
    },
  ],
  detailPanels: [PlatformAdminsPanelComponent],
  actions: [
    {
      key: 'new-complex', label: 'Nuevo conjunto', icon: 'add_home', scope: 'row', permission: 'platform.create', tone: 'primary', writes: false,
      link: () => [COMPLEXES_BASE, 'nuevo'], linkParams: (c) => ({ companyId: c.id }),
    },
    {
      key: 'new-subscription', label: 'Abrir suscripción', icon: 'workspace_premium', scope: 'row', permission: 'platform.create', writes: false,
      visible: (c) => !LIVE_SUBSCRIPTION.includes(c.currentSubscription?.status),
      link: () => [SUBSCRIPTIONS_BASE, 'nuevo'], linkParams: (c) => ({ companyId: c.id }),
    },
    inviteAdminAction('/platform/companies', 'de la empresa'),
    tenantStatusAction('/platform/companies', 'de la empresa'),
  ],
};

// ------------------------------------------------------------------------------------------------
// Conjuntos (/platform/complexes)
// ------------------------------------------------------------------------------------------------

const color = (key: string, label: string): FieldDef => ({
  key, label, type: 'text', maxLength: 7, placeholder: '#1F6F5C', pattern: /^#[0-9a-fA-F]{6}$/, messages: { pattern: 'Formato #RRGGBB' },
});

export const COMPLEXES_RESOURCE: ResourceConfig = {
  endpoint: '/platform/complexes',
  permission: 'platform',
  icon: 'apartment',
  basePath: COMPLEXES_BASE,
  labels: { singular: 'conjunto', plural: 'Conjuntos', withArticle: 'el conjunto', create: 'Nuevo conjunto' },
  searchPlaceholder: 'Buscar por nombre, identificador, NIT, dirección o empresa',
  emptyMessage: 'Crea los conjuntos de cada empresa administradora.',
  exportName: 'conjuntos',
  defaultSort: { field: 'createdAt', direction: 'desc' },

  columns: [
    { key: 'name', header: 'Conjunto', primary: true, sortable: true },
    { key: 'company.displayName', header: 'Empresa', sortable: true, sortField: 'company' },
    { key: 'complexType', header: 'Tipo', labels: COMPLEX_TYPES, hideOnMobile: true },
    { key: 'unitCount', header: 'Inmuebles', type: 'number', sortable: true, align: 'end' },
    { key: 'userCount', header: 'Usuarios', type: 'number', align: 'end', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', sortable: true },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(TENANT_STATUSES) },
    { key: 'companyId', label: 'Empresa', type: 'relation', relation: PLATFORM_COMPANIES_SOURCE },
  ],

  form: [
    {
      title: 'Conjunto',
      fields: [
        { key: 'companyId', label: 'Empresa administradora', type: 'relation', relation: PLATFORM_COMPANIES_SOURCE, required: true, createOnly: true, full: true,
          hint: 'El plan de la empresa limita cuántos conjuntos puede tener' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 200 },
        slugField('Para la dirección del conjunto (ej. torres-del-mar)'),
        { key: 'complexType', label: 'Tipo', type: 'select', default: 'residential', options: optionsOf(COMPLEX_TYPES) },
        { key: 'totalUnits', label: 'Inmuebles (aprox.)', type: 'number', min: 1, max: 100000 },
        { key: 'constructionYear', label: 'Año de construcción', type: 'number', min: 1800, max: 2100 },
      ],
    },
    {
      title: 'Copropiedad',
      fields: [
        { key: 'legalName', label: 'Razón social', type: 'text', maxLength: 200, hint: 'Ej. Conjunto Residencial Torres del Mar P.H.' },
        { key: 'taxId', label: 'NIT', type: 'text', maxLength: 30 },
        { key: 'taxIdDv', label: 'Dígito de verificación', help: 'El último número del NIT, el que va después del guion (en 900123456-7 es el 7).', type: 'text', maxLength: 1, pattern: /^\d$/, messages: { pattern: 'Un dígito' } },
      ],
    },
    { title: 'Ubicación y contacto', fields: [...contactFields, { key: 'neighborhood', label: 'Barrio', type: 'text', maxLength: 120 }] },
    { title: 'Marca', description: 'Colores del conjunto en la aplicación.', fields: [color('primaryColor', 'Color principal'), color('secondaryColor', 'Color secundario')] },
  ],
  toPayload: (b, mode) => (mode === 'create' ? b : dropEmpty(b, ['companyId'])),
  deletable: false,

  title: (c) => c.name,
  subtitle: (c) => c.company?.displayName,
  status: (c) => c.status,
  detail: [
    {
      title: 'Conjunto',
      fields: [
        { key: 'company.displayName', header: 'Empresa', link: (c: any) => [COMPANIES_BASE, c.companyId] },
        { key: 'slug', header: 'Identificador' },
        { key: 'complexType', header: 'Tipo', labels: COMPLEX_TYPES },
        { key: 'legalName', header: 'Razón social' },
        { key: 'taxId', header: 'NIT', value: taxIdLabel },
        { key: 'activatedAt', header: 'Activado', type: 'date' },
      ],
    },
    {
      title: 'Uso',
      fields: [
        { key: 'unitCount', header: 'Inmuebles registrados', type: 'number' },
        { key: 'totalUnits', header: 'Inmuebles declarados', type: 'number' },
        { key: 'userCount', header: 'Usuarios activos', type: 'number' },
        { key: 'subscription.plan.name', header: 'Plan de la empresa' },
        { key: 'subscription.status', header: 'Suscripción', type: 'status', statusDomain: 'sub' },
      ],
    },
    {
      title: 'Ubicación y contacto',
      fields: [
        { key: 'address', header: 'Dirección', value: (c) => [c.address, c.neighborhood].filter(Boolean).join(' · ') || null },
        { key: 'phone', header: 'Teléfono' },
        { key: 'email', header: 'Correo' },
        { key: 'timezone', header: 'Zona horaria' },
      ],
    },
  ],
  detailPanels: [PlatformAdminsPanelComponent],
  actions: [inviteAdminAction('/platform/complexes', 'del conjunto'), tenantStatusAction('/platform/complexes', 'del conjunto')],
};

// ------------------------------------------------------------------------------------------------
// Suscripciones (/platform/subscriptions)
// ------------------------------------------------------------------------------------------------

/** Se le pueden cambiar las condiciones (no cerrada). */
export const subscriptionEditable = (s: any) => !['canceled', 'expired'].includes(s?.status);

/** Formulario → cuerpo: vacíos fuera (el backend pone el precio del plan y los días de prueba). */
export function subscriptionPayload(b: Record<string, unknown>, mode: 'create' | 'edit'): Record<string, unknown> {
  const out = dropEmpty(b, mode === 'create' ? ['price', 'discountPct', 'trialEndsAt', 'startedAt'] : ['price', 'discountPct']);
  if (mode === 'create' && out['status'] !== 'trialing') delete out['trialEndsAt'];
  for (const k of ['price', 'discountPct']) if (k in out) out[k] = Number(out[k]);
  return out;
}

const transition = (key: string, label: string, icon: string, from: string[], message: string, tone?: 'primary' | 'danger'): ResourceAction => ({
  key, label, icon, scope: 'row', permission: 'platform.update', tone,
  visible: (s) => from.includes(s.status),
  confirm: (s) => ({ title: `${label}: ${s.company?.displayName ?? ''}`, message, confirmLabel: label }),
  request: (s) => ({ method: 'post', path: `/platform/subscriptions/${s.id}/${key}` }),
  successMessage: () => 'Suscripción actualizada',
});

export const SUBSCRIPTIONS_RESOURCE: ResourceConfig = {
  endpoint: '/platform/subscriptions',
  permission: 'platform',
  icon: 'workspace_premium',
  basePath: SUBSCRIPTIONS_BASE,
  tabs: SUBSCRIPTION_TABS,
  labels: { singular: 'suscripción', plural: 'Suscripciones', withArticle: 'la suscripción', create: 'Nueva suscripción' },
  searchPlaceholder: 'Buscar por empresa o NIT',
  emptyMessage: 'Las suscripciones definen el plan de cada empresa y si sus conjuntos pueden registrar información.',
  exportName: 'suscripciones',
  defaultSort: { field: 'createdAt', direction: 'desc' },

  columns: [
    { key: 'company.displayName', header: 'Empresa', primary: true, sortable: true, sortField: 'company' },
    { key: 'plan.name', header: 'Plan' },
    { key: 'billingCycle', header: 'Ciclo', labels: BILLING_CYCLES, hideOnMobile: true },
    { key: 'monthlyValue', header: 'Mensual', type: 'money', sortable: true },
    { key: 'currentPeriodEnd', header: 'Periodo hasta', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'sub', sortable: true },
  ],
  filters: [
    { key: 'current', label: 'Solo la actual de cada empresa', type: 'boolean', default: true },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(SUBSCRIPTION_STATUSES) },
    { key: 'planId', label: 'Plan', type: 'relation', relation: PLATFORM_PLANS_SOURCE },
    { key: 'expiring', label: 'Vence en 7 días', type: 'boolean' },
  ],

  form: [
    {
      title: 'Suscripción',
      description: 'Una empresa tiene una sola suscripción vigente. Para cambiar de plan usa «Cambiar plan» en la actual.',
      fields: [
        { key: 'companyId', label: 'Empresa', type: 'relation', relation: PLATFORM_COMPANIES_SOURCE, required: true, createOnly: true, full: true },
        { key: 'planId', label: 'Plan', type: 'relation', relation: PLATFORM_PLANS_SOURCE, required: true, createOnly: true },
        { key: 'status', label: 'Inicia', type: 'select', required: true, default: 'trialing', createOnly: true,
          options: [{ value: 'trialing', label: 'En periodo de prueba' }, { value: 'active', label: 'Activa (pagando)' }] },
        { key: 'trialEndsAt', label: 'Fin de la prueba', type: 'date', visibleWhen: (v) => v['status'] === 'trialing', hint: 'Vacío: los días de prueba del plan' },
      ],
    },
    {
      title: 'Condiciones',
      fields: [
        { key: 'billingCycle', label: 'Ciclo de facturación', type: 'select', required: true, default: 'monthly', options: optionsOf(BILLING_CYCLES) },
        { key: 'price', label: 'Precio por ciclo', type: 'decimal', min: 0, step: 0.01, suffix: '$', hint: 'Vacío: el precio del plan para el ciclo' },
        { key: 'discountPct', label: 'Descuento', type: 'decimal', min: 0, max: 100, step: 0.01, suffix: '%' },
        { key: 'autoRenew', label: 'Renovación automática', type: 'boolean', default: true },
      ],
    },
  ],
  editForm: [
    {
      title: 'Condiciones',
      fields: [
        { key: 'billingCycle', label: 'Ciclo de facturación', type: 'select', required: true, options: optionsOf(BILLING_CYCLES) },
        { key: 'price', label: 'Precio por ciclo', type: 'decimal', required: true, min: 0, step: 0.01, suffix: '$' },
        { key: 'discountPct', label: 'Descuento', type: 'decimal', min: 0, max: 100, step: 0.01, suffix: '%' },
        { key: 'autoRenew', label: 'Renovación automática', type: 'boolean' },
        { key: 'cancelAtPeriodEnd', label: 'Cancelar al terminar el periodo', help: 'La suscripción sigue funcionando hasta el fin del periodo pagado y después no se renueva.', type: 'boolean' },
      ],
    },
    {
      title: 'Vigencia',
      fields: [
        { key: 'trialEndsAt', label: 'Fin de la prueba', type: 'date' },
        { key: 'currentPeriodEnd', label: 'Fin del periodo actual', type: 'date' },
      ],
    },
  ],
  toForm: (s) => ({ ...s, trialEndsAt: s.trialEndsAt?.slice(0, 10) ?? null, currentPeriodEnd: s.currentPeriodEnd?.slice(0, 10) ?? null }),
  toPayload: subscriptionPayload,
  editable: subscriptionEditable,
  deletable: false,

  title: (s) => s.company?.displayName ?? 'Suscripción',
  subtitle: (s) => [s.plan?.name, BILLING_CYCLES[s.billingCycle]].filter(Boolean).join(' · '),
  status: (s) => s.status,
  statusDomain: 'sub',
  detail: [
    {
      title: 'Plan y valor',
      fields: [
        { key: 'company.displayName', header: 'Empresa', link: (s: any) => [COMPANIES_BASE, s.companyId] },
        { key: 'plan.name', header: 'Plan', link: (s: any) => [PLANS_BASE, s.planId] },
        { key: 'billingCycle', header: 'Ciclo', labels: BILLING_CYCLES },
        { key: 'price', header: 'Precio por ciclo', type: 'money' },
        { key: 'discountPct', header: 'Descuento', type: 'number', suffix: ' %' },
        { key: 'monthlyValue', header: 'Valor mensual', type: 'money' },
        { key: 'autoRenew', header: 'Renovación automática', type: 'boolean' },
      ],
    },
    {
      title: 'Vigencia',
      fields: [
        { key: 'startedAt', header: 'Inicio', type: 'date' },
        { key: 'trialEndsAt', header: 'Fin de la prueba', type: 'date' },
        { key: 'currentPeriodStart', header: 'Periodo desde', type: 'date' },
        { key: 'currentPeriodEnd', header: 'Periodo hasta', type: 'date' },
        { key: 'cancelAtPeriodEnd', header: 'Se cancela al terminar el periodo', type: 'boolean' },
        { key: 'canceledAt', header: 'Cancelada', type: 'date' },
        { key: 'cancelReason', header: 'Motivo' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Facturas de la plataforma',
      rows: (s) => s.invoices,
      emptyMessage: 'Sin facturas emitidas.',
      columns: [
        { key: 'invoiceNumber', header: 'Número' },
        { key: 'issueDate', header: 'Emitida', type: 'date' },
        { key: 'dueDate', header: 'Vence', type: 'date' },
        { key: 'total', header: 'Total', type: 'money' },
        { key: 'status', header: 'Estado', type: 'status' },
      ],
    },
  ],
  actions: [
    transition('activate', 'Activar', 'check_circle', ['trialing', 'past_due', 'suspended'],
      'Queda activa y sus conjuntos pueden registrar información. Si el periodo ya terminó, empieza uno nuevo hoy.', 'primary'),
    transition('renew', 'Renovar periodo', 'autorenew', ['active', 'past_due'], 'Suma un ciclo de facturación al periodo actual.'),
    transition('past-due', 'Marcar en mora', 'money_off', ['active'], 'Sigue vigente, pero queda marcada para cobro.'),
    transition('suspend', 'Suspender', 'pause_circle', ['trialing', 'active', 'past_due'],
      'Sus conjuntos quedan en solo lectura hasta que la actives de nuevo.', 'danger'),
    {
      key: 'change-plan', label: 'Cambiar plan', icon: 'swap_horiz', scope: 'row', permission: 'platform.update',
      visible: (s) => LIVE_SUBSCRIPTION.includes(s.status),
      formTitle: 'Cambiar plan', submitLabel: 'Cambiar plan',
      form: [{
        title: 'Nuevo plan',
        description: 'La suscripción actual queda cancelada en el historial y se abre una nueva desde hoy.',
        fields: [
          { key: 'planId', label: 'Plan', type: 'relation', relation: PLATFORM_PLANS_SOURCE, required: true },
          { key: 'billingCycle', label: 'Ciclo', type: 'select', required: true, options: optionsOf(BILLING_CYCLES) },
          { key: 'price', label: 'Precio por ciclo', type: 'decimal', min: 0, step: 0.01, suffix: '$', hint: 'Vacío: el precio del plan' },
          { key: 'discountPct', label: 'Descuento', type: 'decimal', min: 0, max: 100, step: 0.01, suffix: '%' },
        ],
      }],
      initial: (s) => ({ planId: s.planId, billingCycle: s.billingCycle, discountPct: s.discountPct }),
      request: (s, b) => ({ method: 'post', path: `/platform/subscriptions/${s.id}/change-plan`, body: dropEmpty(subscriptionPayload(b, 'edit'), []) }),
      successMessage: (res) => `Plan cambiado a ${res?.plan?.name ?? 'el nuevo plan'}. La nueva suscripción está en el historial de la empresa`,
    },
    {
      key: 'cancel', label: 'Cancelar', icon: 'cancel', scope: 'row', permission: 'platform.update', tone: 'danger',
      visible: (s) => ['trialing', 'active', 'past_due', 'suspended'].includes(s.status),
      formTitle: 'Cancelar suscripción', submitLabel: 'Cancelar suscripción',
      form: (s) => [{
        title: 'Cancelación',
        description: 'Sin suscripción vigente, los conjuntos de la empresa quedan en solo lectura.',
        fields: [
          { key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true },
          ...(s.status === 'active' ? [{ key: 'atPeriodEnd', label: 'Al terminar el periodo actual', type: 'boolean', default: true } as FieldDef] : []),
        ],
      }],
      request: (s, b) => ({ method: 'post', path: `/platform/subscriptions/${s.id}/cancel`, body: { reason: b['reason'], ...(b['atPeriodEnd'] !== undefined ? { atPeriodEnd: !!b['atPeriodEnd'] } : {}) } }),
      successMessage: (res) => (res?.status === 'canceled' ? 'Suscripción cancelada' : 'Se cancelará al terminar el periodo'),
    },
  ],
};

// ------------------------------------------------------------------------------------------------
// Planes (/platform/plans)
// ------------------------------------------------------------------------------------------------

const limitField = (key: string, label: string, suffix?: string): FieldDef => ({ key, label, type: 'number', min: 1, suffix, placeholder: 'Ilimitado' });

export const PLANS_RESOURCE: ResourceConfig = {
  endpoint: '/platform/plans',
  permission: 'platform',
  icon: 'sell',
  basePath: PLANS_BASE,
  tabs: SUBSCRIPTION_TABS,
  labels: { singular: 'plan', plural: 'Planes', withArticle: 'el plan', create: 'Nuevo plan' },
  searchPlaceholder: 'Buscar por nombre o código',
  exportName: 'planes',
  defaultSort: { field: 'sortOrder', direction: 'asc' },

  columns: [
    { key: 'name', header: 'Plan', primary: true, sortable: true },
    { key: 'code', header: 'Código', hideOnMobile: true },
    { key: 'priceMonthly', header: 'Mensual', type: 'money', sortable: true },
    { key: 'priceAnnual', header: 'Anual', type: 'money', hideOnMobile: true },
    { key: 'maxComplexes', header: 'Conjuntos', value: (p) => limitLabel(p.maxComplexes), hideOnMobile: true },
    { key: 'featureKeys', header: 'Funcionalidades', value: (p) => (p.featureKeys ?? []).length, type: 'number', align: 'end', hideOnMobile: true },
    { key: 'subscriberCount', header: 'Empresas', type: 'number', sortable: true, align: 'end' },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [ACTIVE_FILTER],

  form: [
    {
      title: 'Plan',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 40, pattern: /^[a-z0-9_]{2,40}$/, createOnly: true,
          messages: { pattern: 'Minúsculas, números y guion bajo' }, hint: 'No cambia después (ej. professional)' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 100 },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
    {
      title: 'Precios',
      fields: [
        { key: 'priceMonthly', label: 'Precio mensual', type: 'decimal', required: true, min: 0, step: 0.01, suffix: '$' },
        { key: 'priceAnnual', label: 'Precio anual', type: 'decimal', min: 0, step: 0.01, suffix: '$', hint: 'Vacío: 12 veces el mensual' },
        { key: 'trialDays', label: 'Días de prueba', type: 'number', min: 0, max: 365, default: 14 },
      ],
    },
    {
      title: 'Límites',
      description: 'Vacío = ilimitado.',
      fields: [limitField('maxComplexes', 'Conjuntos'), limitField('maxUnits', 'Inmuebles'), limitField('maxUsers', 'Usuarios'), limitField('maxStorageMb', 'Almacenamiento', 'MB')],
    },
    {
      title: 'Publicación',
      fields: [
        { key: 'isPublic', label: 'Visible en la página de precios', type: 'boolean', default: true },
        { key: 'isActive', label: 'Disponible para nuevas suscripciones', type: 'boolean', default: true },
        { key: 'sortOrder', label: 'Orden', type: 'number', min: 0, max: 999, default: 0 },
      ],
    },
  ],
  toPayload: (b, mode) => {
    const out = { ...b };
    if (mode === 'edit') delete out['code'];
    for (const k of ['priceMonthly', 'priceAnnual']) if (!blank(out[k])) out[k] = Number(out[k]);
    return out;
  },
  deletable: (p) => !p.subscriberCount,

  title: (p) => p.name,
  subtitle: (p) => `${money(p.priceMonthly)} al mes · ${p.code}`,
  status: (p) => activeStatus(p),
  detail: [
    {
      title: 'Plan',
      fields: [
        { key: 'description', header: 'Descripción' },
        { key: 'priceMonthly', header: 'Mensual', type: 'money' },
        { key: 'priceAnnual', header: 'Anual', type: 'money' },
        { key: 'trialDays', header: 'Días de prueba', type: 'number' },
        { key: 'subscriberCount', header: 'Empresas con el plan', type: 'number' },
        { key: 'isPublic', header: 'Visible en precios', type: 'boolean' },
      ],
    },
    {
      title: 'Límites',
      fields: [
        { key: 'maxComplexes', header: 'Conjuntos', value: (p) => limitLabel(p.maxComplexes) },
        { key: 'maxUnits', header: 'Inmuebles', value: (p) => limitLabel(p.maxUnits) },
        { key: 'maxUsers', header: 'Usuarios', value: (p) => limitLabel(p.maxUsers) },
        { key: 'maxStorageMb', header: 'Almacenamiento', value: (p) => (blank(p.maxStorageMb) ? 'Ilimitado' : `${p.maxStorageMb} MB`) },
      ],
    },
  ],
  detailPanels: [PlanFeaturesPanelComponent],
};

// ------------------------------------------------------------------------------------------------
// Usuarios de la plataforma (/platform/users)
// ------------------------------------------------------------------------------------------------

const userAction = (key: string, label: string, icon: string, visible: (u: any) => boolean, body: Record<string, unknown>, message: string, tone?: 'primary' | 'danger'): ResourceAction => ({
  key, label, icon, scope: 'row', permission: 'platform.update', tone, visible,
  confirm: (u) => ({ title: `${label}: ${userName(u)}`, message, confirmLabel: label }),
  request: (u) => ({ method: 'patch', path: `/platform/users/${u.id}`, body }),
  successMessage: () => 'Usuario actualizado',
});

export const PLATFORM_USERS_RESOURCE: ResourceConfig = {
  endpoint: '/platform/users',
  permission: 'platform',
  icon: 'manage_accounts',
  basePath: PLATFORM_USERS_BASE,
  labels: { singular: 'usuario', plural: 'Usuarios', withArticle: 'el usuario', create: 'Nuevo superadministrador' },
  searchPlaceholder: 'Buscar por nombre o correo',
  emptyMessage: 'No hay usuarios con ese filtro.',
  exportName: 'usuarios-plataforma',
  defaultSort: { field: 'createdAt', direction: 'desc' },

  columns: [
    { key: 'fullName', header: 'Nombre', primary: true, sortable: true, sortField: 'firstName' },
    { key: 'email', header: 'Correo', sortable: true },
    { key: 'isPlatformAdmin', header: 'Superadministrador', type: 'boolean', hideOnMobile: true },
    { key: 'membershipCount', header: 'Accesos', type: 'number', align: 'end', hideOnMobile: true },
    { key: 'lastLoginAt', header: 'Último ingreso', type: 'datetime', sortable: true, hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'user', sortable: true },
  ],
  filters: [
    { key: 'platformAdmin', label: 'Solo superadministradores', type: 'boolean' },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(PLATFORM_USER_STATUSES) },
  ],

  form: [{
    title: 'Superadministrador',
    description: 'Tendrá acceso total a la consola de la plataforma. Si el correo ya tiene cuenta, se le da el rol; si no, recibe una invitación.',
    fields: adminFields,
  }],
  toPayload: (b) => ({ ...b, lastName: blank(b['lastName']) ? null : b['lastName'] }),
  editable: false,
  deletable: false,

  title: (u) => u.fullName || u.email,
  subtitle: (u) => [u.email, u.isPlatformAdmin ? 'Superadministrador' : null].filter(Boolean).join(' · '),
  status: (u) => u.status,
  statusDomain: 'user',
  detail: [{
    title: 'Cuenta',
    fields: [
      { key: 'email', header: 'Correo' },
      { key: 'phone', header: 'Teléfono' },
      { key: 'isPlatformAdmin', header: 'Superadministrador', type: 'boolean' },
      { key: 'mfaEnabled', header: 'Verificación en dos pasos', type: 'boolean' },
      { key: 'lastLoginAt', header: 'Último ingreso', type: 'datetime' },
      { key: 'lockedUntil', header: 'Bloqueado por intentos hasta', type: 'datetime' },
      { key: 'createdAt', header: 'Creado', type: 'date' },
    ],
  }],
  detailTables: [{
    title: 'Accesos',
    rows: (u) => u.memberships,
    emptyMessage: 'No tiene accesos a empresas ni conjuntos.',
    columns: [
      { key: 'roleName', header: 'Rol' },
      { key: 'place', header: 'Dónde', value: (m: any) => m.complexName ?? m.companyName ?? '—',
        link: (m: any) => (m.complexId ? [COMPLEXES_BASE, m.complexId] : m.companyId ? [COMPANIES_BASE, m.companyId] : null) },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'member' },
    ],
  }],
  actions: [
    {
      key: 'resend', label: 'Reenviar invitación', icon: 'forward_to_inbox', scope: 'row', permission: 'platform.update',
      visible: (u) => u.status === 'pending' && !u.hasPassword,
      confirm: (u) => ({ title: 'Reenviar invitación', message: `Se enviará a ${u.email} un enlace nuevo para crear su contraseña (vence en 7 días).`, confirmLabel: 'Reenviar' }),
      request: (u) => ({ method: 'post', path: `/platform/users/${u.id}/resend-invitation` }),
      successMessage: () => 'Invitación reenviada',
    },
    userAction('grant-admin', 'Hacer superadministrador', 'shield_person', (u) => !u.isPlatformAdmin && ['active', 'pending'].includes(u.status),
      { isPlatformAdmin: true }, 'Tendrá acceso total a la consola de la plataforma y a todos los conjuntos.'),
    userAction('revoke-admin', 'Quitar superadministrador', 'remove_moderator', (u) => u.isPlatformAdmin && !u.isSelf,
      { isPlatformAdmin: false }, 'Conserva sus accesos a empresas y conjuntos, pero ya no entra a la consola.', 'danger'),
    userAction('activate', 'Activar cuenta', 'check_circle', (u) => ['blocked', 'disabled'].includes(u.status),
      { status: 'active' }, 'Puede volver a entrar y se reinician los intentos fallidos.', 'primary'),
    userAction('block', 'Bloquear', 'block', (u) => u.status === 'active' && !u.isSelf,
      { status: 'blocked' }, 'No podrá entrar y se cierran sus sesiones abiertas.', 'danger'),
    userAction('disable', 'Deshabilitar', 'person_off', (u) => ['active', 'blocked', 'pending'].includes(u.status) && !u.isSelf,
      { status: 'disabled' }, 'La cuenta queda fuera de uso y se cierran sus sesiones.', 'danger'),
  ],
};
