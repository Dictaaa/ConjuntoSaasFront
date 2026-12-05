import { FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { PERSONS_SOURCE, PQRS_CATEGORIES_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import { CONTACT_CHANNELS, PQRS_STATUSES, PQRS_TRANSITIONS, PQRS_TYPES, PRIORITIES, RATINGS, activeStatus } from '../../shared/catalogs/labels';
import { PqrsThreadPanelComponent } from './components/pqrs-thread-panel/pqrs-thread-panel.component';

/**
 * PQRS (backend: modules/pqrs). Las mismas configuraciones sirven al personal (/admin/pqrs) y al residente
 * (/portal/pqrs): lo que cambia lo deciden los permisos (pqrs.assign = personal, pqrs.respond, pqrs.create).
 */

const STAFF = 'pqrs.assign';
const CLOSED = ['resolved', 'closed', 'rejected'];
const userName = (u: { firstName?: string; lastName?: string } | null | undefined) => (u ? [u.firstName, u.lastName].filter(Boolean).join(' ') : null);

/** Formulario de cambio de estado: solo los estados válidos desde el actual. "Reabrir" va por su propia acción. */
export function statusForm(current: string): FormSection[] {
  const next = (PQRS_TRANSITIONS[current] ?? []).filter((s) => s !== 'reopened');
  return [
    {
      title: 'Nuevo estado',
      fields: [
        { key: 'status', label: 'Estado', type: 'select', required: true, options: next.map((s) => ({ value: s, label: PQRS_STATUSES[s] ?? s })) },
        {
          key: 'resolutionSummary',
          label: 'Resumen de la solución',
          type: 'textarea',
          maxLength: 5000,
          full: true,
          visibleWhen: (v) => v['status'] === 'resolved',
          requiredWhen: (v) => v['status'] === 'resolved',
          hint: 'El solicitante lo verá al recibir la notificación',
        },
        { key: 'notes', label: 'Nota del cambio', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
  ];
}

const ratingForm = (title: string, required: boolean): FormSection[] => [
  {
    title,
    fields: [
      { key: 'rating', label: 'Calificación de la atención', type: 'select', required, options: optionsOf(RATINGS) },
      { key: 'comment', label: 'Comentario', type: 'textarea', maxLength: 2000, full: true },
    ],
  },
];
const withRating = (body: Record<string, unknown>) => (body['rating'] ? { ...body, rating: Number(body['rating']) } : body);

export interface PqrsResources {
  tabs: ResourceTab[];
  tickets: ResourceConfig;
  categories: ResourceConfig;
}

export function pqrsResources(base: string, opts: { staffTabs?: boolean } = {}): PqrsResources {
  const tabs: ResourceTab[] = opts.staffTabs
    ? [
        { label: 'Solicitudes', link: base, permission: 'pqrs.view', exact: true },
        { label: 'Indicadores', link: `${base}/indicadores`, permission: STAFF },
        { label: 'Categorías', link: `${base}/categorias`, permission: STAFF },
      ]
    : [];

  const tickets: ResourceConfig = {
    endpoint: '/pqrs',
    permission: 'pqrs',
    icon: 'support_agent',
    basePath: base,
    tabs,
    labels: { singular: 'solicitud', plural: 'PQRS', withArticle: 'la solicitud', create: 'Nueva solicitud' },
    searchPlaceholder: 'Buscar por número o asunto',
    emptyMessage: 'Peticiones, quejas, reclamos y sugerencias de los residentes, con su plazo de respuesta.',
    exportName: 'pqrs',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    // El backend no edita ni elimina tickets: todo cambio pasa por estados, respuestas y comentarios.
    editable: false,
    deletable: false,

    columns: [
      { key: 'ticketNumber', header: 'Número', sortable: true, primary: true },
      { key: 'subject', header: 'Asunto' },
      { key: 'requestType', header: 'Tipo', labels: PQRS_TYPES, hideOnMobile: true },
      { key: 'category.name', header: 'Categoría', hideOnMobile: true },
      { key: 'unit.code', header: 'Inmueble', hideOnMobile: true },
      { key: 'priority', header: 'Prioridad', type: 'status', sortable: true, hideOnMobile: true },
      { key: 'dueAt', header: 'Vence', type: 'datetime', sortable: true, hideOnMobile: true },
      { key: 'sla', header: 'Plazo', type: 'status', statusDomain: 'sla', value: (r: any) => r.sla?.state ?? null },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'pqrs', sortable: true },
    ],
    filters: [
      { key: 'status', label: 'Estado', type: 'select', options: optionsOf(PQRS_STATUSES) },
      { key: 'requestType', label: 'Tipo', type: 'select', options: optionsOf(PQRS_TYPES) },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), permission: STAFF },
      { key: 'categoryId', label: 'Categoría', type: 'relation', relation: PQRS_CATEGORIES_SOURCE, permission: STAFF },
      { key: 'overdue', label: 'Plazo', type: 'boolean', options: [{ value: true, label: 'Vencidas' }], permission: STAFF },
      { key: 'mine', label: 'Responsable', type: 'boolean', options: [{ value: true, label: 'Asignadas a mí' }], permission: STAFF },
    ],

    form: [
      {
        title: 'Solicitud',
        fields: [
          { key: 'requestType', label: 'Tipo', type: 'select', options: optionsOf(PQRS_TYPES), required: true, default: 'petition' },
          { key: 'categoryId', label: 'Categoría', type: 'relation', relation: PQRS_CATEGORIES_SOURCE, hint: 'Define el área responsable y el plazo de respuesta' },
          { key: 'subject', label: 'Asunto', type: 'text', required: true, minLength: 3, maxLength: 255, full: true },
          { key: 'description', label: 'Descripción', type: 'textarea', required: true, minLength: 3, maxLength: 10000, full: true },
          { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), hint: 'Si la dejas vacía, la asigna la administración' },
        ],
      },
      {
        title: 'Privacidad',
        fields: [
          { key: 'isAnonymous', label: 'Enviar de forma anónima (la administración no verá quién la escribió)', type: 'boolean', default: false, full: true },
          { key: 'isConfidential', label: 'Confidencial (solo la ve el personal responsable)', type: 'boolean', default: false, full: true },
        ],
      },
      {
        title: 'Registro por la administración',
        description: 'Para solicitudes recibidas por teléfono, correo o en persona.',
        fields: [
          { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, permission: STAFF },
          { key: 'requesterPersonId', label: 'Solicitante', type: 'relation', relation: PERSONS_SOURCE, permission: STAFF },
          { key: 'channel', label: 'Canal de recepción', type: 'select', options: optionsOf(CONTACT_CHANNELS), permission: STAFF },
        ],
      },
    ],

    title: (r) => r.subject,
    subtitle: (r) => [r.ticketNumber, PQRS_TYPES[r.requestType], r.unit?.code].filter(Boolean).join(' · '),
    status: (r) => r.status,
    statusDomain: 'pqrs',
    detail: [
      {
        title: 'Solicitud',
        fields: [
          { key: 'description', header: 'Descripción' },
          { key: 'category.name', header: 'Categoría' },
          { key: 'priority', header: 'Prioridad', labels: PRIORITIES },
          { key: 'requesterPerson.fullName', header: 'Solicitante', value: (r: any) => (r.isAnonymous ? 'Anónimo' : r.requesterPerson?.fullName ?? null) },
          { key: 'channel', header: 'Canal', labels: CONTACT_CHANNELS },
          { key: 'createdAt', header: 'Recibida', type: 'datetime' },
        ],
      },
      {
        title: 'Seguimiento',
        fields: [
          { key: 'assignedToUser', header: 'Responsable', value: (r: any) => userName(r.assignedToUser) },
          { key: 'dueAt', header: 'Plazo', type: 'datetime' },
          { key: 'sla', header: 'Estado del plazo', type: 'status', statusDomain: 'sla', value: (r: any) => r.sla?.state ?? null },
          { key: 'firstResponseAt', header: 'Primera respuesta', type: 'datetime' },
          { key: 'resolvedAt', header: 'Resuelta', type: 'datetime' },
          { key: 'resolutionSummary', header: 'Solución' },
          { key: 'satisfactionRating', header: 'Calificación', value: (r: any) => (r.satisfactionRating ? RATINGS[r.satisfactionRating] : null) },
          { key: 'satisfactionComment', header: 'Comentario del solicitante' },
        ],
      },
    ],
    detailPanels: [PqrsThreadPanelComponent],

    actions: [
      {
        key: 'assign-me',
        label: 'Asignarme',
        icon: 'person_check',
        scope: 'row',
        permission: STAFF,
        visible: (r, ctx) => !CLOSED.includes(r.status) && !!ctx?.userId && r.assignedToUserId !== ctx.userId,
        request: (r, _b, ctx) => ({ method: 'post', path: `/pqrs/${r.id}/assign`, body: { userId: ctx?.userId ?? null } }),
        successMessage: () => 'Te asignaste la solicitud',
      },
      {
        key: 'unassign',
        label: 'Quitar responsable',
        icon: 'person_remove',
        scope: 'row',
        permission: STAFF,
        visible: (r) => !CLOSED.includes(r.status) && !!r.assignedToUserId,
        confirm: () => ({ title: '¿Quitar el responsable?', message: 'La solicitud queda sin asignar.' }),
        request: (r) => ({ method: 'post', path: `/pqrs/${r.id}/assign`, body: { userId: null } }),
        successMessage: () => 'Responsable retirado',
      },
      {
        key: 'status',
        label: 'Cambiar estado',
        icon: 'swap_horiz',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => (PQRS_TRANSITIONS[r.status] ?? []).some((s) => s !== 'reopened'),
        form: (r) => statusForm(r.status),
        formTitle: 'Cambiar estado',
        submitLabel: 'Guardar estado',
        request: (r, body) => ({ method: 'post', path: `/pqrs/${r.id}/status`, body }),
        successMessage: (res) => `Estado: ${PQRS_STATUSES[res?.status] ?? 'actualizado'}`,
      },
      {
        key: 'close',
        label: 'Cerrar',
        icon: 'task_alt',
        scope: 'row',
        tone: 'primary',
        permission: 'pqrs.create',
        // El solicitante confirma que quedó resuelta (el personal la cierra con "Cambiar estado").
        visible: (r, ctx) => r.status === 'resolved' && !ctx?.can(STAFF),
        form: ratingForm('¿Cómo te atendimos?', false),
        formTitle: 'Cerrar solicitud',
        submitLabel: 'Cerrar solicitud',
        request: (r, body) => ({ method: 'post', path: `/pqrs/${r.id}/close`, body: withRating(body) }),
        successMessage: () => 'Solicitud cerrada. ¡Gracias!',
      },
      {
        key: 'rate',
        label: 'Calificar',
        icon: 'star',
        scope: 'row',
        permission: 'pqrs.create',
        visible: (r, ctx) => r.status === 'closed' && !r.satisfactionRating && !ctx?.can(STAFF),
        form: ratingForm('Calificación', true),
        formTitle: 'Calificar la atención',
        submitLabel: 'Enviar calificación',
        request: (r, body) => ({ method: 'post', path: `/pqrs/${r.id}/rate`, body: withRating(body) }),
        successMessage: () => '¡Gracias por tu calificación!',
      },
      {
        key: 'reopen',
        label: 'Reabrir',
        icon: 'replay',
        scope: 'row',
        permission: 'pqrs.create',
        visible: (r) => CLOSED.includes(r.status),
        form: [
          {
            title: 'Motivo',
            fields: [{ key: 'reason', label: '¿Por qué la reabres?', type: 'textarea', required: true, minLength: 5, maxLength: 1000, full: true }],
          },
        ],
        formTitle: 'Reabrir solicitud',
        submitLabel: 'Reabrir',
        request: (r, body) => ({ method: 'post', path: `/pqrs/${r.id}/reopen`, body }),
        successMessage: () => 'Solicitud reabierta',
      },
      {
        key: 'maintenance',
        label: 'Crear solicitud de mantenimiento',
        icon: 'build',
        scope: 'row',
        permission: STAFF,
        visible: (r) => !r.maintenanceRequestId && !['closed', 'rejected'].includes(r.status) && ['damage_report', 'petition', 'complaint', 'claim', 'other'].includes(r.requestType),
        formTitle: 'Enviar a mantenimiento',
        submitLabel: 'Crear solicitud',
        form: (r) => [
          {
            title: 'Mantenimiento',
            description: 'Se crea una solicitud de mantenimiento aprobada y enlazada a esta PQRS.',
            fields: [
              { key: 'title', label: 'Título', type: 'text', minLength: 3, maxLength: 200, default: r.subject?.slice(0, 200), full: true },
              { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: r.priority ?? 'medium' },
              { key: 'locationDescription', label: 'Ubicación', type: 'text', maxLength: 255 },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/pqrs/${r.id}/maintenance-request`, body }),
        successMessage: () => 'Solicitud de mantenimiento creada',
      },
    ],
  };

  const categories: ResourceConfig = {
    endpoint: '/pqrs/categories',
    permission: 'pqrs',
    permissions: { view: 'pqrs.view', create: STAFF, update: STAFF, delete: STAFF },
    icon: 'category',
    basePath: `${base}/categorias`,
    tabs,
    labels: { singular: 'categoría', plural: 'Categorías de PQRS', withArticle: 'la categoría', create: 'Nueva categoría' },
    searchPlaceholder: 'Buscar por código o nombre',
    emptyMessage: 'Las categorías ordenan las solicitudes y definen el plazo de respuesta de cada tipo.',
    exportName: 'categorias-pqrs',
    // El backend no expone GET /:id: se edita desde el listado con una acción.
    rowLink: null,
    editable: false,
    columns: [
      { key: 'code', header: 'Código', primary: true },
      { key: 'name', header: 'Nombre' },
      { key: 'defaultSlaHours', header: 'Plazo de respuesta', type: 'number', suffix: ' h' },
      { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
    ],
    form: [
      {
        title: 'Categoría',
        fields: [
          { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. SEG', hint: 'Se guarda en mayúsculas' },
          { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150, placeholder: 'Ej. Seguridad' },
          { key: 'defaultSlaHours', label: 'Plazo de respuesta', help: 'Tiempo máximo para responder las solicitudes de esta categoría. Las que lo superan se marcan como vencidas.', type: 'number', min: 1, max: 8760, suffix: 'h', hint: 'Ley 1755 de 2015: 15 días hábiles para peticiones' },
          { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
        ],
      },
    ],
    title: (r) => r.name,
    actions: [
      {
        key: 'edit',
        label: 'Editar',
        icon: 'edit',
        scope: 'row',
        inList: true,
        permission: STAFF,
        formTitle: 'Editar categoría',
        submitLabel: 'Guardar',
        initial: (r) => ({ ...r }),
        form: [
          {
            title: 'Categoría',
            fields: [
              { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150 },
              { key: 'defaultSlaHours', label: 'Plazo de respuesta', help: 'Tiempo máximo para responder las solicitudes de esta categoría. Las que lo superan se marcan como vencidas.', type: 'number', min: 1, max: 8760, suffix: 'h' },
              { key: 'isActive', label: 'Activa', type: 'boolean' },
            ],
          },
        ],
        request: (r, body) => ({ method: 'patch', path: `/pqrs/categories/${r.id}`, body: { defaultSlaHours: null, ...body } }),
        successMessage: () => 'Categoría actualizada',
      },
    ],
  };

  return { tabs, tickets, categories };
}
