import { ACTIVE_FILTER, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { DOCUMENT_STATUSES, DOCUMENT_TYPES_LABELS, DOCUMENT_VISIBILITY, activeStatus } from '../../shared/catalogs/labels';
import { DOCUMENT_CATEGORIES_SOURCE, ROLES_SOURCE } from '../../shared/catalogs/relations';
import { DocumentFilePanelComponent } from './components/document-file-panel/document-file-panel.component';
import { DOCUMENT_ACCEPT } from './documents.constants';

/**
 * Documentos del conjunto (backend: /documents · documents.service.js). La administración los gestiona en /admin/documentos;
 * residentes y propietarios los consultan en /portal/documentos con la misma configuración: el backend decide qué ve cada uno.
 */
export { ADMIN_DOCUMENTS_BASE, PORTAL_DOCUMENTS_BASE } from './documents.constants';
const STAFF = ['documents.create', 'documents.update'];

const pad = (x: number) => String(x).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Estado que se muestra: un vigente que entra en sus días de aviso aparece "Por vencer"; uno con fecha pasada, "Vencido". */
export function documentStatus(d: any, today = todayIso()): string {
  if (d?.status !== 'active' || !d?.expiresAt) return d?.status;
  const exp = String(d.expiresAt).slice(0, 10);
  if (exp < today) return 'expired';
  return exp <= addDays(today, d.reminderDays ?? 30) ? 'expiring' : 'active';
}

/** "manual, 2026" → ['manual', '2026'] (sin repetidos ni vacíos). */
export const parseTags = (v: unknown): string[] =>
  [...new Set(String(v ?? '').split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 20);

/** Formulario → cuerpo del backend. */
export function documentPayload(b: Record<string, unknown>, mode: 'create' | 'edit'): Record<string, unknown> {
  const out: Record<string, unknown> = { ...b, tags: parseTags(b['tags']) };
  if (mode === 'create' && !out['fileId']) delete out['fileId'];
  if (mode === 'create' && !out['visibility']) delete out['visibility']; // el backend usa la de la categoría
  return out;
}

const docForm = (create: boolean): FormSection[] => [
  {
    title: 'Documento',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 255, full: true },
      { key: 'docType', label: 'Tipo', type: 'select', options: optionsOf(DOCUMENT_TYPES_LABELS), default: 'other', required: true },
      { key: 'categoryId', label: 'Categoría', type: 'relation', relation: DOCUMENT_CATEGORIES_SOURCE },
      { key: 'documentNumber', label: 'Número o radicado', type: 'text', maxLength: 60 },
      { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 4000 },
      { key: 'tags', label: 'Etiquetas', type: 'text', maxLength: 400, hint: 'Separadas por comas', full: true },
      ...(create ? [{ key: 'fileId', label: 'Archivo', type: 'file' as const, accept: DOCUMENT_ACCEPT, maxSizeMb: 20, full: true, hint: 'PDF, imágenes u Office, hasta 20 MB. Puedes subir versiones nuevas después.' }] : []),
    ],
  },
  {
    title: 'Vigencia',
    description: 'Para pólizas, contratos y certificados: el sistema los marca "Por vencer" en sus días de aviso.',
    fields: [
      { key: 'issueDate', label: 'Fecha de expedición', type: 'date' },
      { key: 'expiresAt', label: 'Vence', type: 'date' },
      { key: 'reminderDays', label: 'Avisar con', help: 'Cuántos días antes del vencimiento se avisa a la administración (pólizas, contratos, certificados).', type: 'number', min: 0, max: 365, suffix: 'días', default: 30, visibleWhen: (v) => !!v['expiresAt'] },
      ...(create ? [] : [{ key: 'status', label: 'Estado', type: 'select' as const, options: optionsOf(DOCUMENT_STATUSES), required: true }]),
    ],
  },
  {
    title: 'Acceso',
    fields: [
      { key: 'visibility', label: 'Quién lo ve', type: 'select', options: optionsOf(DOCUMENT_VISIBILITY), required: !create, hint: create ? 'Vacío = la de la categoría' : undefined },
      { key: 'isConfidential', label: 'Confidencial', type: 'boolean', default: false, hint: 'Se marca así en el listado' },
    ],
  },
];

const tagsText = (d: any) => (Array.isArray(d?.tags) ? d.tags.join(', ') : '');

export function documentsResources(basePath: string, opts: { staff?: boolean } = {}): { documents: ResourceConfig; categories: ResourceConfig; tabs: ResourceTab[] } {
  const staff = !!opts.staff;
  const tabs: ResourceTab[] = staff
    ? [
        { label: 'Documentos', link: basePath, permission: 'documents.view', exact: true },
        { label: 'Categorías', link: `${basePath}/categorias`, permission: STAFF },
      ]
    : [];

  const documents: ResourceConfig = {
    endpoint: '/documents',
    permission: 'documents',
    icon: 'folder',
    basePath,
    tabs,
    labels: { singular: 'documento', plural: 'Documentos', withArticle: 'el documento', create: 'Nuevo documento' },
    searchPlaceholder: 'Buscar por título, descripción o número',
    emptyMessage: staff ? 'Sube el reglamento, el manual de convivencia, las actas, contratos y pólizas del conjunto.' : 'Aún no hay documentos publicados para ti.',
    exportName: 'documentos',
    defaultSort: { field: 'createdAt', direction: 'desc' },

    columns: [
      { key: 'title', header: 'Documento', sortable: true, primary: true },
      { key: 'docType', header: 'Tipo', labels: DOCUMENT_TYPES_LABELS, hideOnMobile: true },
      { key: 'category.name', header: 'Categoría', hideOnMobile: true },
      ...(staff ? [{ key: 'visibility', header: 'Visible para', labels: DOCUMENT_VISIBILITY, hideOnMobile: true }] : []),
      { key: 'expiresAt', header: 'Vence', type: 'date', sortable: true, hideOnMobile: true },
      { key: 'createdAt', header: 'Publicado', type: 'date', sortable: true },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'doc', value: (d) => documentStatus(d) },
    ],
    filters: [
      { key: 'categoryId', label: 'Categoría', type: 'relation', relation: DOCUMENT_CATEGORIES_SOURCE },
      { key: 'docType', label: 'Tipo', type: 'select', options: optionsOf(DOCUMENT_TYPES_LABELS) },
      { key: 'visibility', label: 'Visible para', type: 'select', options: optionsOf(DOCUMENT_VISIBILITY), permission: STAFF },
      { key: 'status', label: 'Estado', type: 'select', options: optionsOf(DOCUMENT_STATUSES), permission: STAFF },
      { key: 'expiring', label: 'Por vencer o vencidos', type: 'boolean', permission: STAFF },
    ],

    form: docForm(true),
    editForm: docForm(false),
    toForm: (d) => ({ ...d, tags: tagsText(d) }),
    toPayload: documentPayload,

    title: (d) => d.title,
    subtitle: (d) => [DOCUMENT_TYPES_LABELS[d.docType], d.category?.name, d.documentNumber].filter(Boolean).join(' · '),
    status: (d) => documentStatus(d),
    statusDomain: 'doc',
    detail: [
      {
        title: 'Documento',
        fields: [
          { key: 'docType', header: 'Tipo', labels: DOCUMENT_TYPES_LABELS },
          { key: 'category.name', header: 'Categoría' },
          { key: 'documentNumber', header: 'Número o radicado' },
          { key: 'description', header: 'Descripción' },
          { key: 'tags', header: 'Etiquetas', value: tagsText },
          { key: 'issueDate', header: 'Expedición', type: 'date' },
          { key: 'expiresAt', header: 'Vence', type: 'date' },
          ...(staff ? [
            { key: 'visibility', header: 'Visible para', labels: DOCUMENT_VISIBILITY },
            { key: 'isConfidential', header: 'Confidencial', type: 'boolean' as const },
          ] : []),
        ],
      },
    ],
    detailPanels: [DocumentFilePanelComponent],

    actions: staff
      ? [
          {
            key: 'access', label: 'Acceso por roles', icon: 'lock_person', scope: 'row', permission: 'documents.update',
            formTitle: 'Acceso por roles', submitLabel: 'Guardar acceso',
            form: [{
              title: 'Roles con acceso',
              description: 'El documento queda restringido: además de la administración, solo lo ven los roles de la lista. Una lista vacía quita los accesos concedidos.',
              fields: [{
                key: 'entries', label: 'Roles', type: 'array', full: true, maxItems: 100, addLabel: 'Agregar rol',
                itemFields: [
                  { key: 'roleId', label: 'Rol', type: 'relation', relation: ROLES_SOURCE, required: true },
                  { key: 'canDownload', label: 'Puede descargar', type: 'boolean', default: true },
                ],
              }],
            }],
            initial: (d) => ({ entries: (d.documentPermissions ?? []).filter((p: any) => p.roleId).map((p: any) => ({ roleId: p.roleId, canDownload: !!p.canDownload })) }),
            request: (d, b) => ({ method: 'put', path: `/documents/${d.id}/permissions`, body: {
              // Se conservan los accesos por usuario que existan (este formulario solo maneja roles).
              entries: [
                ...((b['entries'] as any[]) ?? []).filter((e) => e.roleId).map((e) => ({ roleId: e.roleId, canDownload: !!e.canDownload })),
                ...(d.documentPermissions ?? []).filter((p: any) => p.userId).map((p: any) => ({ userId: p.userId, canDownload: !!p.canDownload, canEdit: !!p.canEdit })),
              ],
            } }),
            successMessage: () => 'Acceso actualizado',
          },
          {
            key: 'archive', label: 'Archivar', icon: 'archive', scope: 'row', permission: 'documents.update',
            visible: (d) => d.status === 'active' || d.status === 'expired',
            confirm: () => ({ title: 'Archivar documento', message: 'Deja de verse en el portal. Lo puedes reactivar editándolo.', confirmLabel: 'Archivar' }),
            request: (d) => ({ method: 'patch', path: `/documents/${d.id}`, body: { status: 'archived' } }),
            successMessage: () => 'Documento archivado',
          },
        ]
      : [],
    deletable: staff,
    creatable: staff,
    editable: staff,
  };

  const categories: ResourceConfig = {
    endpoint: '/document-categories',
    permission: 'documents',
    permissions: { view: 'documents.view' },
    icon: 'folder_open',
    basePath: `${basePath}/categorias`,
    tabs,
    labels: { singular: 'categoría', plural: 'Categorías de documentos', withArticle: 'la categoría', create: 'Nueva categoría' },
    searchPlaceholder: 'Buscar categoría',
    defaultSort: { field: 'sortOrder', direction: 'asc' },
    rowLink: null,
    columns: [
      { key: 'code', header: 'Código' },
      { key: 'name', header: 'Nombre', primary: true },
      { key: 'defaultVisibility', header: 'Visibilidad por defecto', labels: DOCUMENT_VISIBILITY, hideOnMobile: true },
      { key: 'retentionYears', header: 'Conservar (años)', type: 'number', hideOnMobile: true },
      { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
    ],
    filters: [ACTIVE_FILTER],
    form: [{
      title: 'Categoría',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, minLength: 2, maxLength: 40, pattern: /^[A-Za-z0-9_-]+$/, messages: { pattern: 'Letras, números, guion o guion bajo' } },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 150 },
        { key: 'defaultVisibility', label: 'Visibilidad por defecto', type: 'select', options: optionsOf(DOCUMENT_VISIBILITY), default: 'admin_only', required: true },
        { key: 'retentionYears', label: 'Conservar', help: 'Cuántos años se debe guardar el documento. Por ejemplo, los libros y soportes contables se conservan al menos 10 años. Es informativo.', type: 'number', min: 0, max: 100, suffix: 'años' },
        { key: 'sortOrder', label: 'Orden', type: 'number', min: 0, max: 1000, default: 0 },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 1000 },
      ],
    }],
    title: (c) => c.name,
  };

  return { documents, categories, tabs };
}
