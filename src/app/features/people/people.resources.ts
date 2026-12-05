import { ACTIVE_FILTER, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { DOCUMENT_TYPES, MEMBERSHIP_STATUSES, PERSON_KINDS, activeStatus } from '../../shared/catalogs/labels';
import { PERSONS_SOURCE, ROLES_SOURCE } from '../../shared/catalogs/relations';
import { LIVE_MEMBERSHIP, MembershipPermissionsPanelComponent } from './components/membership-permissions-panel/membership-permissions-panel.component';
import { PersonUnitsPanelComponent } from './components/person-units-panel/person-units-panel.component';
import { RolePermissionsPanelComponent } from './components/role-permissions-panel/role-permissions-panel.component';

const BASE = '/admin/personas';
const isLegal = (v: Record<string, unknown>) => v['personKind'] === 'legal';

export const PEOPLE_TABS: ResourceTab[] = [
  { label: 'Personas', link: BASE, permission: 'persons.view', exact: true },
  { label: 'Usuarios', link: `${BASE}/usuarios`, permission: 'users.view' },
  { label: 'Roles y permisos', link: `${BASE}/roles`, permission: 'roles.view' },
];

/**
 * Personas: propietarios, residentes, contactos (backend: /persons · persons.validator.js).
 * Natural → nombres y apellidos obligatorios; jurídica → razón social (misma regla que el backend).
 */
export const PERSONS_RESOURCE: ResourceConfig = {
  endpoint: '/persons',
  permission: 'persons',
  icon: 'group',
  basePath: BASE,
  tabs: PEOPLE_TABS,
  labels: { singular: 'persona', plural: 'Personas', withArticle: 'a', create: 'Nueva persona' },
  searchPlaceholder: 'Buscar por nombre, documento, correo o celular',
  emptyMessage: 'Registra propietarios, arrendatarios y residentes para asociarlos a los inmuebles.',
  exportName: 'personas',
  defaultSort: { field: 'fullName', direction: 'asc' },

  columns: [
    { key: 'fullName', header: 'Nombre', sortable: true, primary: true },
    { key: 'documentNumber', header: 'Documento', sortable: true, value: (p) => `${p.documentType ?? ''} ${p.documentNumber}`.trim() },
    { key: 'email', header: 'Correo', hideOnMobile: true },
    { key: 'mobile', header: 'Celular' },
    { key: 'personKind', header: 'Tipo', labels: { natural: 'Natural', legal: 'Jurídica' }, hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', value: activeStatus, hideOnMobile: true },
  ],
  filters: [
    { key: 'personKind', label: 'Tipo', type: 'select', options: optionsOf(PERSON_KINDS) },
    { key: 'documentType', label: 'Documento', type: 'select', options: optionsOf(DOCUMENT_TYPES) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Identificación',
      fields: [
        { key: 'personKind', label: 'Tipo de persona', help: 'Natural: una persona. Jurídica: una empresa (por ejemplo, la dueña de un local); en ese caso se usa la razón social y el NIT.', type: 'select', options: optionsOf(PERSON_KINDS), default: 'natural', required: true },
        { key: 'documentType', label: 'Tipo de documento', type: 'select', options: optionsOf(DOCUMENT_TYPES), default: 'CC', required: true },
        { key: 'documentNumber', label: 'Número de documento', type: 'text', required: true, minLength: 3, maxLength: 30,
          pattern: /^[0-9A-Za-z.-]+$/, messages: { pattern: 'Solo números, letras, puntos y guiones' } },
        { key: 'firstName', label: 'Nombres', type: 'text', maxLength: 100, visibleWhen: (v) => !isLegal(v), requiredWhen: (v) => !isLegal(v) },
        { key: 'lastName', label: 'Apellidos', type: 'text', maxLength: 100, visibleWhen: (v) => !isLegal(v) },
        { key: 'legalName', label: 'Razón social', type: 'text', maxLength: 200, full: true, visibleWhen: isLegal, requiredWhen: isLegal },
        { key: 'birthDate', label: 'Fecha de nacimiento', type: 'date', visibleWhen: (v) => !isLegal(v) },
        { key: 'nationality', label: 'Nacionalidad', type: 'text', maxLength: 60, visibleWhen: (v) => !isLegal(v) },
      ],
    },
    {
      title: 'Contacto',
      description: 'Se usan para notificaciones, cobros y autorizaciones de portería.',
      fields: [
        { key: 'email', label: 'Correo electrónico', type: 'email', maxLength: 254 },
        { key: 'mobile', label: 'Celular', type: 'tel', maxLength: 30 },
        { key: 'whatsapp', label: 'WhatsApp', type: 'tel', maxLength: 30, hint: 'Si es distinto al celular' },
        { key: 'phone', label: 'Teléfono fijo', type: 'tel', maxLength: 30 },
        { key: 'correspondenceAddress', label: 'Dirección de correspondencia', help: 'Dónde enviarle cartas o citaciones si es distinta del inmueble, por ejemplo propietarios que no viven en el conjunto.', type: 'text', maxLength: 500, full: true },
      ],
    },
    {
      title: 'Otros datos',
      fields: [
        { key: 'occupation', label: 'Ocupación', type: 'text', maxLength: 120, visibleWhen: (v) => !isLegal(v) },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
        { key: 'notes', label: 'Notas internas', type: 'textarea', maxLength: 2000 },
      ],
    },
  ],

  title: (p) => p.fullName || p.legalName || `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() || p.documentNumber,
  subtitle: (p) => `${DOCUMENT_TYPES[p.documentType] ?? p.documentType ?? ''} ${p.documentNumber}`.trim(),
  status: (p) => (p.isActive === false ? 'inactive' : null),
  detail: [
    {
      title: 'Identificación',
      fields: [
        { key: 'personKind', header: 'Tipo', labels: PERSON_KINDS },
        { key: 'documentType', header: 'Tipo de documento', labels: DOCUMENT_TYPES },
        { key: 'documentNumber', header: 'Número' },
        { key: 'birthDate', header: 'Fecha de nacimiento', type: 'date' },
        { key: 'nationality', header: 'Nacionalidad' },
        { key: 'occupation', header: 'Ocupación' },
      ],
    },
    {
      title: 'Contacto',
      fields: [
        { key: 'email', header: 'Correo' },
        { key: 'mobile', header: 'Celular' },
        { key: 'whatsapp', header: 'WhatsApp' },
        { key: 'phone', header: 'Teléfono' },
        { key: 'correspondenceAddress', header: 'Dirección' },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  detailPanels: [PersonUnitsPanelComponent],
};

// ---------------------------------------------------------------------------------------------------------------------
// Usuarios del conjunto (backend: /memberships) — cada fila es un acceso: usuario + rol (un usuario puede tener varios).
// ---------------------------------------------------------------------------------------------------------------------

/** Nombre del usuario de una membresía (o su correo si aún no lo tiene). */
export const memberName = (m: any): string => [m?.user?.firstName, m?.user?.lastName].filter(Boolean).join(' ') || m?.user?.email || 'Usuario';

/** Estado que se muestra: el invitado que aún no crea su contraseña aparece "Sin activar" mientras su acceso siga vigente. */
export const memberStatus = (m: any): string => (m?.user?.status === 'pending' && LIVE_MEMBERSHIP.includes(m?.status) ? 'pending' : m?.status);

const isLive = (m: any) => LIVE_MEMBERSHIP.includes(m?.status);
const manageable = (m: any) => isLive(m) && !m?.isSelf;
const nullIfEmpty = (v: unknown) => (v === '' || v === undefined ? null : v);

const accessFields: FormSection = {
  title: 'Acceso',
  description: 'El rol define qué puede hacer en el conjunto. Asocia la persona si es propietario, residente o empleado: así ve sus viviendas, pagos o turnos.',
  fields: [
    { key: 'roleId', label: 'Rol', type: 'relation', relation: ROLES_SOURCE, required: true },
    { key: 'personId', label: 'Persona', type: 'relation', relation: PERSONS_SOURCE, hint: 'Opcional' },
    { key: 'validUntil', label: 'Acceso hasta', type: 'date', hint: 'Vacío = sin vencimiento (ej. contratistas o administración temporal)' },
  ],
};

export const USERS_RESOURCE: ResourceConfig = {
  endpoint: '/memberships',
  permission: 'users',
  permissions: { create: ['users.invite', 'users.create'] },
  icon: 'manage_accounts',
  basePath: `${BASE}/usuarios`,
  tabs: PEOPLE_TABS,
  labels: { singular: 'usuario', plural: 'Usuarios', withArticle: 'el usuario', create: 'Invitar usuario' },
  searchPlaceholder: 'Buscar por nombre, correo o persona',
  emptyMessage: 'Invita a la administración, el consejo, la portería y los residentes para que entren a la plataforma.',
  exportName: 'usuarios',

  columns: [
    { key: 'name', header: 'Nombre', primary: true, value: memberName },
    { key: 'user.email', header: 'Correo' },
    { key: 'role.name', header: 'Rol' },
    { key: 'person.fullName', header: 'Persona', hideOnMobile: true },
    { key: 'user.lastLoginAt', header: 'Último ingreso', type: 'datetime', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'member', value: memberStatus },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(MEMBERSHIP_STATUSES) },
    { key: 'roleId', label: 'Rol', type: 'relation', relation: ROLES_SOURCE },
  ],

  form: [
    {
      title: 'Usuario',
      description: 'Si el correo no tiene cuenta, le llega una invitación para crear su contraseña. Si ya la tiene, solo se le da acceso a este conjunto.',
      fields: [
        { key: 'email', label: 'Correo electrónico', type: 'email', required: true, maxLength: 254, createOnly: true },
        { key: 'firstName', label: 'Nombres', type: 'text', required: true, maxLength: 100, createOnly: true },
        { key: 'lastName', label: 'Apellidos', type: 'text', maxLength: 100, createOnly: true },
        { key: 'phone', label: 'Celular', type: 'tel', maxLength: 30, createOnly: true },
      ],
    },
    accessFields,
  ],
  editForm: [accessFields],
  toPayload: (b) => ({ ...b, personId: nullIfEmpty(b['personId']), validUntil: nullIfEmpty(b['validUntil']) }),
  editable: manageable,
  deletable: false,

  title: memberName,
  subtitle: (m) => [m.role?.name, m.user?.email].filter(Boolean).join(' · '),
  status: memberStatus,
  statusDomain: 'member',
  detail: [
    {
      title: 'Cuenta',
      fields: [
        { key: 'user.email', header: 'Correo' },
        { key: 'user.phone', header: 'Celular' },
        { key: 'user.status', header: 'Cuenta', type: 'status', statusDomain: 'member' },
        { key: 'user.lastLoginAt', header: 'Último ingreso', type: 'datetime' },
      ],
    },
    {
      title: 'Acceso al conjunto',
      fields: [
        { key: 'role.name', header: 'Rol' },
        { key: 'person.fullName', header: 'Persona' },
        { key: 'validFrom', header: 'Desde', type: 'datetime' },
        { key: 'validUntil', header: 'Hasta', type: 'date' },
        { key: 'invitedAt', header: 'Invitado el', type: 'datetime' },
        { key: 'acceptedAt', header: 'Aceptó la invitación', type: 'datetime' },
      ],
    },
  ],
  detailPanels: [{ component: MembershipPermissionsPanelComponent, permission: ['roles.view', 'roles.assign_permissions'] }],

  actions: [
    {
      key: 'resend', label: 'Reenviar invitación', icon: 'forward_to_inbox', scope: 'row', permission: ['users.invite', 'users.create'], inList: true,
      visible: (m) => isLive(m) && m.user?.status === 'pending',
      confirm: (m) => ({ title: 'Reenviar invitación', message: `Se enviará a ${m.user?.email} un enlace nuevo para crear su contraseña (vence en 7 días). El anterior deja de servir.`, confirmLabel: 'Reenviar' }),
      request: (m) => ({ method: 'post', path: `/memberships/${m.id}/resend-invitation` }),
      successMessage: () => 'Invitación reenviada',
    },
    {
      key: 'suspend', label: 'Suspender', icon: 'block', scope: 'row', permission: 'users.update', tone: 'danger',
      visible: (m) => manageable(m) && m.status !== 'suspended',
      confirm: (m) => ({ title: 'Suspender acceso', message: `${memberName(m)} no podrá entrar a este conjunto con el rol ${m.role?.name ?? ''} hasta que lo reactives.`, confirmLabel: 'Suspender' }),
      request: (m) => ({ method: 'patch', path: `/memberships/${m.id}`, body: { status: 'suspended' } }),
      successMessage: () => 'Acceso suspendido',
    },
    {
      key: 'reactivate', label: 'Reactivar', icon: 'check_circle', scope: 'row', permission: 'users.update', tone: 'primary',
      visible: (m) => manageable(m) && m.status === 'suspended',
      request: (m) => ({ method: 'patch', path: `/memberships/${m.id}`, body: { status: 'active' } }),
      successMessage: () => 'Acceso reactivado',
    },
    {
      key: 'revoke', label: 'Quitar acceso', icon: 'person_remove', scope: 'row', permission: 'users.delete', tone: 'danger',
      visible: manageable,
      confirm: (m) => ({ title: 'Quitar acceso', message: `${memberName(m)} deja de tener el rol ${m.role?.name ?? ''} en este conjunto. Queda en el historial y puedes invitarlo de nuevo.`, confirmLabel: 'Quitar acceso' }),
      request: (m) => ({ method: 'delete', path: `/memberships/${m.id}` }),
      successMessage: () => 'Acceso retirado',
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// Roles (backend: /roles) — los del sistema se consultan y duplican; los del conjunto se editan con la matriz de permisos.
// ---------------------------------------------------------------------------------------------------------------------

export const ROLE_KINDS: Record<string, string> = { system: 'Del sistema', custom: 'Del conjunto' };
const roleKind = (r: any) => (r.isSystem ? 'Del sistema' : r.complexId ? 'Del conjunto' : 'De la empresa');

export const ROLES_RESOURCE: ResourceConfig = {
  endpoint: '/roles',
  permission: 'roles',
  icon: 'admin_panel_settings',
  basePath: `${BASE}/roles`,
  tabs: PEOPLE_TABS,
  labels: { singular: 'rol', plural: 'Roles y permisos', withArticle: 'el rol', create: 'Nuevo rol' },
  searchPlaceholder: 'Buscar rol',
  emptyMessage: 'Crea roles propios para dar a cada persona solo los permisos que necesita.',
  exportName: 'roles',

  columns: [
    { key: 'name', header: 'Rol', primary: true },
    { key: 'kind', header: 'Tipo', value: roleKind },
    { key: 'permissionCount', header: 'Permisos', type: 'number' },
    { key: 'memberCount', header: 'Usuarios', type: 'number' },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus, hideOnMobile: true },
  ],
  filters: [
    { key: 'kind', label: 'Tipo', type: 'select', options: optionsOf(ROLE_KINDS) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Rol',
      description: 'Después de crearlo marca sus permisos en la matriz. Para partir de un rol existente usa «Duplicar» en ese rol.',
      fields: [
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 120 },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 500 },
        { key: 'isActive', label: 'Activo', type: 'boolean', default: true, hint: 'Un rol inactivo no se puede asignar a nuevos usuarios' },
      ],
    },
  ],
  toPayload: (b) => ({ ...b, description: nullIfEmpty(b['description']) }),
  editable: (r) => !!r.editable,
  deletable: (r) => !!r.editable && !r.memberCount,

  title: (r) => r.name,
  subtitle: (r) => [roleKind(r), r.description].filter(Boolean).join(' · '),
  status: (r) => (r.isActive === false ? 'inactive' : null),
  detail: [
    {
      title: 'Rol',
      fields: [
        { key: 'code', header: 'Código' },
        { key: 'kind', header: 'Tipo', value: roleKind },
        { key: 'memberCount', header: 'Usuarios con este rol', type: 'number' },
        { key: 'description', header: 'Descripción' },
      ],
    },
  ],
  detailPanels: [RolePermissionsPanelComponent],

  actions: [
    {
      key: 'duplicate', label: 'Duplicar', icon: 'content_copy', scope: 'row', permission: 'roles.create',
      formTitle: 'Duplicar rol', submitLabel: 'Crear rol',
      form: [{ title: 'Nuevo rol', description: 'Se crea con los mismos permisos; luego puedes ajustarlos.', fields: [
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 120 },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 500 },
      ] }],
      initial: (r) => ({ name: `${r.name} (copia)`.slice(0, 120), description: r.description ?? '' }),
      request: (r, b) => ({ method: 'post', path: '/roles', body: { name: b['name'], description: nullIfEmpty(b['description']), permissions: r.permissions ?? [] } }),
      successMessage: (res) => `Rol «${res?.name ?? ''}» creado`,
    },
  ],
};
