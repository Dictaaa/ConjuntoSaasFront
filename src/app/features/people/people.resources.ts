import { ACTIVE_FILTER, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { DOCUMENT_TYPES, PERSON_KINDS, activeStatus } from '../../shared/catalogs/labels';
import { PersonUnitsPanelComponent } from './components/person-units-panel/person-units-panel.component';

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
        { key: 'personKind', label: 'Tipo de persona', type: 'select', options: optionsOf(PERSON_KINDS), default: 'natural', required: true },
        { key: 'documentType', label: 'Tipo de documento', type: 'select', options: optionsOf(DOCUMENT_TYPES), default: 'CC', required: true },
        { key: 'documentNumber', label: 'Número de documento', type: 'text', required: true, minLength: 3, maxLength: 30,
          pattern: /^[0-9A-Za-z.\-]+$/, messages: { pattern: 'Solo números, letras, puntos y guiones' } },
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
        { key: 'correspondenceAddress', label: 'Dirección de correspondencia', type: 'text', maxLength: 500, full: true },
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
