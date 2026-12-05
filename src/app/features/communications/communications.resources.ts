import { FieldDef, FormSection, RelationSource, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { BUILDINGS_SOURCE, FLOORS_SOURCE, PERSONS_SOURCE, ROLES_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import {
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_TYPES,
  AUDIENCE_LABELS,
  AUDIENCE_TYPES,
  NOTIFICATION_CHANNELS,
  PRIORITIES,
  activeStatus,
} from '../../shared/catalogs/labels';
import { AnnouncementAudiencePanelComponent } from './components/announcement-audience-panel/announcement-audience-panel.component';
import { AnnouncementBodyPanelComponent } from './components/announcement-body-panel/announcement-body-panel.component';

/**
 * Comunicados (backend: modules/communications). La misma configuración sirve a la administración
 * (/admin/comunicados) y al residente (/portal/comunicados): el backend solo le muestra al residente
 * los publicados y dirigidos a él, y los permisos deciden las acciones (announcements.publish = personal).
 */

const STAFF = 'announcements.publish';
const EDITABLE = ['draft', 'scheduled'];

/**
 * Destinatarios por tipo de audiencia: cada tipo es una lista de un solo campo (torre, inmueble o persona).
 * Agregar un tipo nuevo es agregar una entrada aquí y en AUDIENCE_TYPES.
 */
interface AudienceTarget {
  type: string;
  /** Campo del formulario (lista). */
  key: string;
  /** Campo del destino en el backend (announcement_targets). */
  idKey: string;
  label: string;
  addLabel: string;
  relation: RelationSource;
}

export const AUDIENCE_TARGETS: AudienceTarget[] = [
  { type: 'building', key: 'buildingTargets', idKey: 'buildingId', label: 'Torre o bloque', addLabel: 'Agregar torre', relation: BUILDINGS_SOURCE },
  { type: 'floor', key: 'floorTargets', idKey: 'floorId', label: 'Piso', addLabel: 'Agregar piso', relation: FLOORS_SOURCE },
  { type: 'unit', key: 'unitTargets', idKey: 'unitId', label: 'Inmueble', addLabel: 'Agregar inmueble', relation: UNITS_SOURCE },
  { type: 'role', key: 'roleTargets', idKey: 'roleId', label: 'Rol', addLabel: 'Agregar rol', relation: ROLES_SOURCE },
  { type: 'custom', key: 'personTargets', idKey: 'personId', label: 'Persona', addLabel: 'Agregar persona', relation: PERSONS_SOURCE },
];

const targetField = (t: AudienceTarget): FieldDef => ({
  key: t.key,
  label: AUDIENCE_TYPES[t.type],
  type: 'array',
  full: true,
  minItems: 1,
  maxItems: 500,
  addLabel: t.addLabel,
  visibleWhen: (v) => v['audienceType'] === t.type,
  itemFields: [{ key: t.idKey, label: t.label, type: 'relation', relation: t.relation, required: true }],
});

/** Formulario → cuerpo del backend: las listas por tipo se convierten en `targets`. */
export function announcementPayload(body: Record<string, unknown>): Record<string, unknown> {
  const out = { ...body };
  for (const t of AUDIENCE_TARGETS) delete out[t.key];
  const type = body['audienceType'] as string | null | undefined;
  if (!type || !(type in AUDIENCE_TYPES)) {
    // Audiencia que el front no sabe armar: se conserva la guardada.
    delete out['audienceType'];
    return out;
  }
  const target = AUDIENCE_TARGETS.find((t) => t.type === type);
  const items = (target ? (body[target.key] as Record<string, unknown>[] | undefined) ?? [] : []).filter((i) => i[target!.idKey]);
  out['targets'] = target ? [...new Map(items.map((i) => [i[target.idKey], { targetType: type, [target.idKey]: i[target.idKey] }])).values()] : [];
  return out;
}

/** Registro → formulario de edición: `announcementTargets` se reparte en las listas por tipo. */
export function announcementFormValues(row: any): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  for (const t of AUDIENCE_TARGETS) {
    out[t.key] = ((row.announcementTargets ?? []) as any[]).filter((x) => x.targetType === t.type).map((x) => ({ [t.idKey]: x[t.idKey] }));
  }
  return out;
}

const channelsOf = (r: any): string | null =>
  [r.sendInApp && 'in_app', r.sendEmail && 'email', r.sendWhatsapp && 'whatsapp', r.sendPush && 'push']
    .filter(Boolean)
    .map((c) => NOTIFICATION_CHANNELS[c as string])
    .join(', ') || null;

const audienceSummary = (r: any): string => {
  const label = AUDIENCE_LABELS[r.audienceType] ?? r.audienceType ?? AUDIENCE_LABELS['all'];
  const n = (r.announcementTargets ?? []).length;
  return r.audienceType && r.audienceType !== 'all' && n ? `${label} (${n})` : label;
};

/** Resumen de la entrega por canal: { in_app: 40, email: 12 } → "En la app: 40 · Correo: 12". */
const byChannel = (m: Record<string, number> | undefined): string =>
  Object.entries(m ?? {})
    .map(([c, n]) => `${NOTIFICATION_CHANNELS[c] ?? c}: ${n}`)
    .join(' · ');

const deliveryLines = (d: any): string[] => {
  const lines: string[] = [];
  if (d && Object.keys(d.created ?? {}).length) lines.push(`Notificaciones creadas — ${byChannel(d.created)}`);
  if (d && Object.keys(d.skipped ?? {}).length) lines.push(`Omitidas (sin dato de contacto, sin dispositivo o desactivadas por el usuario) — ${byChannel(d.skipped)}`);
  return lines;
};

const isScheduledAhead = (r: any) => !!r.scheduledFor && new Date(r.scheduledFor).getTime() > Date.now() + 60_000;

const FORM: FormSection[] = [
  {
    title: 'Comunicado',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 255, full: true },
      { key: 'announcementType', label: 'Tipo', type: 'select', options: optionsOf(ANNOUNCEMENT_TYPES), default: 'general' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: 'medium' },
      { key: 'body', label: 'Mensaje', type: 'textarea', required: true, maxLength: 20000, full: true },
    ],
  },
  {
    title: 'Destinatarios',
    description: 'Llega a los propietarios y a los residentes que reciben notificaciones de cada inmueble. Por rol, a los usuarios de ese rol asociados a una persona.',
    fields: [
      { key: 'audienceType', label: 'Enviar a', type: 'select', options: optionsOf(AUDIENCE_TYPES), default: 'all' },
      ...AUDIENCE_TARGETS.map(targetField),
    ],
  },
  {
    title: 'Entrega',
    fields: [
      { key: 'sendInApp', label: 'Notificación en la app', type: 'boolean', default: true },
      { key: 'sendEmail', label: 'Correo electrónico', type: 'boolean', default: false },
      { key: 'sendWhatsapp', label: 'WhatsApp', type: 'boolean', default: false, feature: 'whatsapp' },
      { key: 'sendPush', label: 'Notificación push', help: 'Aviso que aparece en el celular aunque la app esté cerrada, si la persona aceptó recibir notificaciones.', type: 'boolean', default: false },
      { key: 'requiresReadConfirmation', label: 'Pedir confirmación de lectura', help: 'Cada destinatario debe pulsar "Leído". Así sabes quién lo vio; útil para convocatorias y avisos importantes.', type: 'boolean', default: false },
      { key: 'isPinned', label: 'Fijar al inicio del listado', type: 'boolean', default: false },
    ],
  },
  {
    title: 'Programación',
    fields: [
      { key: 'scheduledFor', label: 'Publicar el', type: 'datetime', hint: 'Vacío: se publica al pulsar "Publicar"' },
      { key: 'expiresAt', label: 'Vence el', type: 'datetime', hint: 'Después de esta fecha los residentes dejan de verlo' },
    ],
  },
];

export interface CommunicationsResources {
  tabs: ResourceTab[];
  announcements: ResourceConfig;
  templates: ResourceConfig;
}

export function communicationsResources(base: string, opts: { staff?: boolean } = {}): CommunicationsResources {
  const tabs: ResourceTab[] = opts.staff
    ? [
        { label: 'Comunicados', link: base, permission: 'announcements.view', exact: true },
        { label: 'Plantillas', link: `${base}/plantillas`, permission: 'settings.view' },
      ]
    : [];

  const announcements: ResourceConfig = {
    endpoint: '/announcements',
    permission: 'announcements',
    icon: 'campaign',
    basePath: base,
    tabs,
    labels: { singular: 'comunicado', plural: 'Comunicados', withArticle: 'el comunicado', create: 'Nuevo comunicado' },
    searchPlaceholder: 'Buscar por título',
    emptyMessage: opts.staff
      ? 'Avisos para todo el conjunto, una torre, unos inmuebles o personas específicas, por app, correo o WhatsApp.'
      : 'Aquí verás los avisos de la administración.',
    exportName: 'comunicados',
    // Orden del backend: fijados primero, luego los más recientes.
    columns: opts.staff
      ? [
          { key: 'title', header: 'Título', primary: true },
          { key: 'announcementType', header: 'Tipo', labels: ANNOUNCEMENT_TYPES, hideOnMobile: true },
          { key: 'priority', header: 'Prioridad', type: 'status', sortable: true, hideOnMobile: true },
          { key: 'audienceType', header: 'Destinatarios', labels: AUDIENCE_LABELS, hideOnMobile: true },
          { key: 'isPinned', header: 'Fijado', type: 'boolean', hideOnMobile: true },
          { key: 'publishedAt', header: 'Publicado', type: 'datetime', sortable: true, hideOnMobile: true },
          { key: 'status', header: 'Estado', type: 'status' },
        ]
      : [
          { key: 'title', header: 'Título', primary: true },
          { key: 'announcementType', header: 'Tipo', labels: ANNOUNCEMENT_TYPES },
          { key: 'priority', header: 'Prioridad', type: 'status', hideOnMobile: true },
          { key: 'publishedAt', header: 'Fecha', type: 'datetime' },
        ],
    filters: opts.staff
      ? [
          { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ANNOUNCEMENT_STATUSES) },
          { key: 'announcementType', label: 'Tipo', type: 'select', options: optionsOf(ANNOUNCEMENT_TYPES) },
          { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES) },
        ]
      : [
          { key: 'unread', label: 'Lectura', type: 'boolean', options: [{ value: true, label: 'Sin leer' }, { value: false, label: 'Leídos' }] },
          { key: 'announcementType', label: 'Tipo', type: 'select', options: optionsOf(ANNOUNCEMENT_TYPES) },
        ],

    form: FORM,
    toPayload: (body) => announcementPayload(body),
    toForm: announcementFormValues,
    editable: (r) => EDITABLE.includes(r.status),
    // Un comunicado publicado no se elimina: se archiva.
    deletable: (r) => r.status !== 'published',

    title: (r) => r.title,
    subtitle: (r) =>
      [ANNOUNCEMENT_TYPES[r.announcementType], r.isPinned ? 'Fijado' : null, r.requiresReadConfirmation ? 'Requiere confirmación de lectura' : null]
        .filter(Boolean)
        .join(' · '),
    status: (r) => (opts.staff ? r.status : r.priority === 'urgent' || r.priority === 'emergency' ? r.priority : null),
    detail: opts.staff
      ? [
          {
            title: 'Envío',
            fields: [
              { key: 'priority', header: 'Prioridad', labels: PRIORITIES },
              { key: 'audienceType', header: 'Destinatarios', value: audienceSummary },
              { key: 'channels', header: 'Canales', value: channelsOf },
              { key: 'requiresReadConfirmation', header: 'Confirmación de lectura', type: 'boolean' },
              { key: 'scheduledFor', header: 'Programado para', type: 'datetime' },
              { key: 'publishedAt', header: 'Publicado', type: 'datetime' },
              { key: 'expiresAt', header: 'Vence', type: 'datetime' },
              { key: 'createdAt', header: 'Creado', type: 'datetime' },
            ],
          },
        ]
      : [
          {
            title: 'Datos',
            fields: [
              { key: 'publishedAt', header: 'Publicado', type: 'datetime' },
              { key: 'expiresAt', header: 'Vigente hasta', type: 'datetime' },
              { key: 'myStatus.readConfirmedAt', header: 'Confirmaste la lectura', type: 'datetime' },
            ],
          },
        ],
    detailPanels: [AnnouncementBodyPanelComponent, { component: AnnouncementAudiencePanelComponent, permission: STAFF }],

    actions: [
      {
        key: 'publish',
        label: 'Publicar',
        icon: 'send',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => EDITABLE.includes(r.status),
        confirm: (r) =>
          isScheduledAhead(r)
            ? { title: '¿Programar el comunicado?', message: 'Se publicará automáticamente en la fecha indicada.', confirmLabel: 'Programar' }
            : { title: '¿Publicar el comunicado?', message: 'Se enviará ahora a todos los destinatarios. Después ya no se puede editar.', confirmLabel: 'Publicar' },
        request: (r) => ({ method: 'post', path: `/announcements/${r.id}/publish` }),
        result: (res) =>
          res?.scheduled
            ? { title: 'Comunicado programado', lines: ['Se publicará automáticamente en la fecha indicada.'] }
            : { title: 'Comunicado publicado', lines: [`Destinatarios: ${res?.recipients ?? 0}`, ...deliveryLines(res?.delivery)] },
      },
      {
        key: 'remind',
        label: 'Enviar recordatorio',
        icon: 'notifications_active',
        scope: 'row',
        permission: STAFF,
        visible: (r) => r.status === 'published',
        confirm: (r) => ({
          title: '¿Enviar un recordatorio?',
          message: r.requiresReadConfirmation ? 'Se envía a quienes no han confirmado la lectura. Solo uno por día.' : 'Se envía a quienes no lo han leído. Solo uno por día.',
          confirmLabel: 'Enviar',
        }),
        request: (r) => ({ method: 'post', path: `/announcements/${r.id}/remind` }),
        result: (res) => ({ title: 'Recordatorio enviado', lines: [`Pendientes: ${res?.pending ?? 0}`, ...deliveryLines(res?.delivery)] }),
      },
      {
        key: 'archive',
        label: 'Archivar',
        icon: 'archive',
        scope: 'row',
        permission: STAFF,
        visible: (r) => r.status === 'published' || r.status === 'scheduled',
        confirm: (r) => ({
          title: '¿Archivar el comunicado?',
          message: r.status === 'scheduled' ? 'Se cancela la publicación programada.' : 'Los residentes dejarán de verlo en su listado.',
          confirmLabel: 'Archivar',
        }),
        request: (r) => ({ method: 'post', path: `/announcements/${r.id}/archive` }),
        successMessage: () => 'Comunicado archivado',
      },
      {
        key: 'confirm-read',
        label: 'Confirmar lectura',
        icon: 'task_alt',
        scope: 'row',
        tone: 'primary',
        permission: 'announcements.view',
        // Solo el destinatario (el backend envía myStatus únicamente a quien no es personal).
        visible: (r) => !!r.requiresReadConfirmation && !!r.myStatus && !r.myStatus.readConfirmedAt,
        confirm: () => ({ title: '¿Confirmas que leíste el comunicado?', confirmLabel: 'Sí, lo leí' }),
        request: (r) => ({ method: 'post', path: `/announcements/${r.id}/confirm` }),
        successMessage: () => 'Lectura confirmada',
      },
    ],
  };

  const templateForm = (withKey: boolean): FormSection[] => [
    {
      title: 'Plantilla',
      fields: [
        ...(withKey
          ? [
              { key: 'code', label: 'Código', type: 'text' as const, required: true, minLength: 2, maxLength: 80, placeholder: 'Ej. invoice_issued' },
              { key: 'channel', label: 'Canal', type: 'select' as const, required: true, options: optionsOf(NOTIFICATION_CHANNELS), default: 'email' },
              { key: 'language', label: 'Idioma', type: 'text' as const, maxLength: 5, default: 'es' },
            ]
          : []),
        { key: 'subject', label: 'Asunto', type: 'text', maxLength: 255, full: true, hint: 'Solo para correo' },
        { key: 'body', label: 'Mensaje', type: 'textarea', required: true, maxLength: 20000, full: true, hint: 'Usa {{variable}} para insertar datos, p. ej. {{nombre}}' },
        { key: 'variables', label: 'Variables', type: 'text', maxLength: 1000, full: true, placeholder: 'nombre, valor, fecha', hint: 'Separadas por coma' },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
      ],
    },
  ];
  /** "a, b , c" ↔ ['a','b','c'] */
  const templateBody = (body: Record<string, unknown>) =>
    'variables' in body
      ? { ...body, variables: String(body['variables'] ?? '').split(',').map((v) => v.trim()).filter(Boolean) }
      : body;
  const templateInitial = (r: any) => ({ ...r, variables: (r.variables ?? []).join(', ') });

  const templates: ResourceConfig = {
    endpoint: '/notification-templates',
    permission: 'settings',
    permissions: { view: 'settings.view', create: 'settings.update', update: 'settings.update', delete: 'settings.update' },
    icon: 'mail',
    basePath: `${base}/plantillas`,
    tabs,
    labels: { singular: 'plantilla', plural: 'Plantillas de mensajes', withArticle: 'la plantilla', create: 'Nueva plantilla' },
    emptyMessage: 'Textos de las notificaciones automáticas. Las del conjunto reemplazan a las globales de la plataforma.',
    exportName: 'plantillas',
    // El endpoint devuelve todas sin paginar ni buscar, y no tiene GET /:id: se editan desde el listado.
    searchable: false,
    rowLink: null,
    editable: false,
    deletable: (r) => !!r.complexId,
    columns: [
      { key: 'code', header: 'Código', primary: true },
      { key: 'channel', header: 'Canal', labels: NOTIFICATION_CHANNELS },
      { key: 'subject', header: 'Asunto', hideOnMobile: true },
      { key: 'origin', header: 'Origen', value: (r: any) => (r.complexId ? 'Del conjunto' : 'Global'), hideOnMobile: true },
      { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
    ],
    form: templateForm(true),
    toPayload: (body) => templateBody(body),
    title: (r) => r.code,
    actions: [
      {
        key: 'edit',
        label: 'Editar',
        icon: 'edit',
        scope: 'row',
        inList: true,
        permission: 'settings.update',
        visible: (r) => !!r.complexId,
        formTitle: 'Editar plantilla',
        submitLabel: 'Guardar',
        initial: templateInitial,
        form: templateForm(false),
        request: (r, body) => ({ method: 'patch', path: `/notification-templates/${r.id}`, body: templateBody(body) }),
        successMessage: () => 'Plantilla actualizada',
      },
      {
        key: 'customize',
        label: 'Personalizar',
        icon: 'edit_note',
        scope: 'row',
        inList: true,
        permission: 'settings.update',
        // Crea la versión del conjunto (con el mismo código y canal), que reemplaza a la global.
        visible: (r) => !r.complexId,
        formTitle: 'Personalizar plantilla',
        submitLabel: 'Crear versión del conjunto',
        initial: templateInitial,
        form: templateForm(false),
        request: (r, body) => ({
          method: 'post',
          path: '/notification-templates',
          body: { ...templateBody(body), code: r.code, channel: r.channel, language: r.language ?? 'es' },
        }),
        successMessage: () => 'Versión del conjunto creada',
      },
      {
        key: 'preview',
        label: 'Vista previa',
        icon: 'visibility',
        scope: 'row',
        inList: true,
        permission: 'settings.view',
        writes: false,
        formTitle: 'Vista previa',
        submitLabel: 'Ver',
        form: (r) => [
          {
            title: 'Valores de ejemplo',
            description: (r.variables ?? []).length ? undefined : 'La plantilla no declara variables.',
            fields: ((r.variables ?? []) as string[]).map((v) => ({ key: v, label: v, type: 'text' as const, maxLength: 500 })),
          },
        ],
        request: (r, body) => ({ method: 'post', path: '/notification-templates/preview', body: { subject: r.subject ?? null, body: r.body, variables: body } }),
        result: (res) => ({ title: res?.subject || 'Vista previa', lines: String(res?.body ?? '').split('\n') }),
      },
    ],
  };

  return { tabs, announcements, templates };
}
