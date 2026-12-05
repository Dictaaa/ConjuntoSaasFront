import { ACTIVE_FILTER, FormSection, FormValues, ResourceAction, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { VisitQrPanelComponent } from './components/visit-qr-panel/visit-qr-panel.component';
import { ACCESS_POINTS_SOURCE, BUILDINGS_SOURCE, PERSONS_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import {
  ACCESS_DIRECTIONS, ACCESS_METHODS, ACCESS_POINT_TYPES, ACCESS_SUBJECTS, ALERT_SEVERITIES, ALERT_TYPES, AUTHORIZATION_METHODS,
  DOCUMENT_TYPES, VEHICLE_TYPES, VISIT_STATUSES, VISIT_TYPES, WALK_IN_AUTHORIZATION, activeStatus,
} from '../../shared/catalogs/labels';

/**
 * Portería (backend: modules/access). Las mismas pantallas viven en dos áreas con rutas distintas
 * (/admin/porteria y /gate), así que las configuraciones se arman con una fábrica por ruta base.
 */

/** Estados en los que la visita aún no ha entrado (se puede editar, ingresar, rechazar o cancelar). */
export const WAITING_VISIT = ['preauthorized', 'expected'];
const STAFF = 'visitors.check_in';
const PLATE = /^[A-Za-z0-9-]{3,15}$/;

const reasonForm = (label: string, min: number, hint?: string): FormSection[] => [
  { title: label, fields: [{ key: 'reason', label, type: 'textarea', required: true, minLength: min, maxLength: 500, full: true, hint }] },
];

/** Datos del visitante: el formulario es plano y el backend los espera anidados en `visitor`. */
const VISITOR_KEYS: Record<string, string> = {
  visitorDocumentType: 'documentType',
  visitorDocumentNumber: 'documentNumber',
  visitorFullName: 'fullName',
  visitorPhone: 'phone',
  visitorCompany: 'companyName',
};

export function visitPayload(body: Record<string, unknown>, mode: 'create' | 'edit'): Record<string, unknown> {
  if (mode === 'edit') return body;
  const out: Record<string, unknown> = {};
  const visitor: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (k in VISITOR_KEYS) visitor[VISITOR_KEYS[k]] = v;
    else out[k] = k === 'vehiclePlate' && typeof v === 'string' ? v.toUpperCase() : v;
  }
  return { ...out, visitor };
}

const isWalkIn = (v: FormValues) => !!v['authorizationMethod'] && v['authorizationMethod'] !== 'preauthorized';

export interface AccessResources {
  tabs: ResourceTab[];
  visits: ResourceConfig;
  onSite: ResourceConfig;
  visitors: ResourceConfig;
  events: ResourceConfig;
  alerts: ResourceConfig;
  accessPoints: ResourceConfig;
}

export function accessResources(base: string, opts: { scanner?: boolean } = {}): AccessResources {
  const tabs: ResourceTab[] = [
    ...(opts.scanner ? [{ label: 'Escáner', link: `${base}/escaner`, permission: STAFF }] : []),
    { label: 'Visitas', link: `${base}/visitas`, permission: 'visitors.view' },
    { label: 'Dentro ahora', link: `${base}/dentro`, permission: STAFF },
    { label: 'Directorio', link: `${base}/directorio`, permission: STAFF },
    { label: 'Alertas', link: `${base}/alertas`, permission: 'access.view' },
    { label: 'Historial', link: `${base}/historial`, permission: 'access.view' },
    { label: 'Puntos de acceso', link: `${base}/puntos`, permission: 'access.view' },
  ];
  const visitsPath = `${base}/visitas`;

  // ------------------------------------------------------------ Acciones de visita (se usan en Visitas y en Dentro ahora)
  const checkIn: ResourceAction = {
    key: 'check-in',
    inList: true,
    label: 'Registrar ingreso',
    icon: 'login',
    scope: 'row',
    tone: 'primary',
    permission: STAFF,
    visible: (r) => WAITING_VISIT.includes(r.status),
    formTitle: 'Registrar ingreso',
    submitLabel: 'Registrar ingreso',
    form: [
      {
        title: 'Ingreso',
        description: 'Se valida la vigencia y la lista negra. Si el visitante está vetado, el ingreso queda denegado y se genera una alerta.',
        fields: [
          { key: 'accessPointId', label: 'Punto de acceso', type: 'relation', relation: ACCESS_POINTS_SOURCE },
          { key: 'vehiclePlate', label: 'Placa', type: 'text', maxLength: 15, pattern: PLATE, messages: { pattern: 'Placa inválida' } },
          { key: 'notes', label: 'Observaciones', type: 'textarea', maxLength: 1000, full: true },
        ],
      },
    ],
    request: (r, body) => ({
      method: 'post',
      path: `/visits/${r.id}/check-in`,
      body: { ...body, ...(typeof body['vehiclePlate'] === 'string' ? { vehiclePlate: body['vehiclePlate'].toUpperCase() } : {}) },
    }),
    successMessage: (res) => `Ingreso registrado: ${res?.visitor?.fullName ?? 'visitante'}`,
  };
  const checkOut: ResourceAction = {
    key: 'check-out',
    inList: true,
    label: 'Registrar salida',
    icon: 'logout',
    scope: 'row',
    permission: 'visitors.check_out',
    visible: (r) => r.status === 'checked_in',
    confirm: (r) => ({ title: `¿Registrar la salida de ${r.visitor?.fullName ?? 'el visitante'}?` }),
    request: (r) => ({ method: 'post', path: `/visits/${r.id}/check-out`, body: {} }),
    successMessage: () => 'Salida registrada',
  };

  // ------------------------------------------------------------ Visitas
  const visits: ResourceConfig = {
    endpoint: '/visits',
    permission: 'visitors',
    icon: 'badge',
    basePath: visitsPath,
    tabs,
    labels: { singular: 'visita', plural: 'Visitas', withArticle: 'la visita', create: 'Registrar visita' },
    searchPlaceholder: 'Buscar por visitante, documento o placa',
    emptyMessage: 'Aquí aparecen las visitas preautorizadas por los residentes y los ingresos que registre la portería.',
    exportName: 'visitas',
    defaultSort: { field: 'createdAt', direction: 'desc' },
    deletable: false,
    editable: (r) => WAITING_VISIT.includes(r.status),
    toPayload: visitPayload,

    columns: [
      { key: 'visitor.fullName', header: 'Visitante', primary: true },
      { key: 'visitor.documentNumber', header: 'Documento', hideOnMobile: true },
      { key: 'unit.code', header: 'Destino' },
      { key: 'visitType', header: 'Tipo', labels: VISIT_TYPES, hideOnMobile: true },
      { key: 'expectedArrival', header: 'Llegada esperada', type: 'datetime', sortable: true, hideOnMobile: true },
      { key: 'checkedInAt', header: 'Ingresó', type: 'datetime', sortable: true },
      { key: 'vehiclePlate', header: 'Placa', hideOnMobile: true },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'visit' },
    ],
    filters: [
      { key: 'status', label: 'Estado', type: 'select', options: optionsOf(VISIT_STATUSES) },
      { key: 'visitType', label: 'Tipo', type: 'select', options: optionsOf(VISIT_TYPES) },
      { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
    ],

    form: [
      {
        title: 'Visitante',
        description: 'Si la persona ya visitó el conjunto se reutiliza su registro, con su historial y su estado en la lista negra.',
        fields: [
          { key: 'visitorDocumentType', label: 'Tipo de documento', type: 'select', options: optionsOf(DOCUMENT_TYPES), default: 'CC', required: true },
          { key: 'visitorDocumentNumber', label: 'Número de documento', type: 'text', required: true, minLength: 3, maxLength: 30 },
          { key: 'visitorFullName', label: 'Nombre completo', type: 'text', required: true, minLength: 2, maxLength: 200 },
          { key: 'visitorPhone', label: 'Celular', type: 'tel', maxLength: 30 },
          { key: 'visitorCompany', label: 'Empresa', type: 'text', maxLength: 150, hint: 'Para domicilios, contratistas y servicios' },
        ],
      },
      {
        title: 'Visita',
        fields: [
          { key: 'unitId', label: 'Inmueble de destino', type: 'relation', relation: UNITS_SOURCE, required: true },
          { key: 'visitType', label: 'Tipo de visita', type: 'select', options: optionsOf(VISIT_TYPES), default: 'guest', required: true },
          { key: 'purpose', label: 'Motivo', type: 'text', maxLength: 255 },
          { key: 'expectedArrival', label: 'Llegada esperada', type: 'datetime' },
          { key: 'validUntil', label: 'Autorización válida hasta', help: 'Después de esta fecha y hora el código QR deja de servir y portería ya no deja entrar a la visita con él.', type: 'datetime', hint: 'Por defecto, según la política del conjunto (24 h)' },
          { key: 'companionsCount', label: 'Acompañantes', type: 'number', min: 0, max: 50, default: 0 },
          { key: 'vehiclePlate', label: 'Placa del vehículo', type: 'text', maxLength: 15, pattern: PLATE, messages: { pattern: 'Placa inválida' } },
          { key: 'vehicleType', label: 'Tipo de vehículo', type: 'select', options: optionsOf(VEHICLE_TYPES) },
          { key: 'notes', label: 'Observaciones', type: 'textarea', maxLength: 1000, full: true },
        ],
      },
      {
        title: 'Registro en portería',
        description: 'Para visitantes que llegan sin preautorización: indica cómo y quién autorizó el ingreso.',
        fields: [
          {
            key: 'authorizationMethod',
            label: 'Autorización',
            type: 'select',
            options: optionsOf(WALK_IN_AUTHORIZATION),
            default: 'preauthorized',
            permission: STAFF,
          },
          {
            key: 'authorizedByPersonId',
            label: 'Autorizó',
            type: 'relation',
            relation: PERSONS_SOURCE,
            permission: STAFF,
            visibleWhen: isWalkIn,
            requiredWhen: isWalkIn,
            hint: 'Propietario o residente del inmueble',
          },
          { key: 'checkIn', label: 'Registrar el ingreso ahora', type: 'boolean', default: false, permission: STAFF, full: true },
          { key: 'accessPointId', label: 'Punto de acceso', type: 'relation', relation: ACCESS_POINTS_SOURCE, permission: STAFF, visibleWhen: (v) => !!v['checkIn'] },
        ],
      },
    ],
    editForm: [
      {
        title: 'Visita',
        fields: [
          { key: 'purpose', label: 'Motivo', type: 'text', maxLength: 255 },
          { key: 'expectedArrival', label: 'Llegada esperada', type: 'datetime' },
          { key: 'validUntil', label: 'Autorización válida hasta', help: 'Después de esta fecha y hora el código QR deja de servir y portería ya no deja entrar a la visita con él.', type: 'datetime' },
          { key: 'companionsCount', label: 'Acompañantes', type: 'number', min: 0, max: 50 },
          { key: 'vehiclePlate', label: 'Placa del vehículo', type: 'text', maxLength: 15, pattern: PLATE, messages: { pattern: 'Placa inválida' } },
          { key: 'vehicleType', label: 'Tipo de vehículo', type: 'select', options: optionsOf(VEHICLE_TYPES) },
          { key: 'notes', label: 'Observaciones', type: 'textarea', maxLength: 1000, full: true },
        ],
      },
    ],

    title: (r) => r.visitor?.fullName ?? 'Visita',
    subtitle: (r) => [VISIT_TYPES[r.visitType], r.unit?.code && `hacia ${r.unit.code}`].filter(Boolean).join(' · ') || null,
    status: (r) => r.status,
    statusDomain: 'visit',
    detail: [
      {
        title: 'Visitante',
        fields: [
          { key: 'visitor.documentType', header: 'Tipo de documento', labels: DOCUMENT_TYPES },
          { key: 'visitor.documentNumber', header: 'Documento' },
          { key: 'visitor.phone', header: 'Celular' },
          { key: 'visitor.companyName', header: 'Empresa' },
          { key: 'blocked', header: 'Lista negra', type: 'status', value: (r: any) => (r.visitor?.isBlocked ? 'blocked' : null) },
        ],
      },
      {
        title: 'Autorización',
        fields: [
          { key: 'unit.code', header: 'Destino' },
          { key: 'purpose', header: 'Motivo' },
          { key: 'authorizationMethod', header: 'Autorizada por', labels: AUTHORIZATION_METHODS },
          { key: 'authorizedByPerson.fullName', header: 'Autorizó' },
          { key: 'validFrom', header: 'Válida desde', type: 'datetime' },
          { key: 'validUntil', header: 'Válida hasta', type: 'datetime' },
        ],
      },
      {
        title: 'Ingreso y salida',
        fields: [
          { key: 'expectedArrival', header: 'Llegada esperada', type: 'datetime' },
          { key: 'checkedInAt', header: 'Ingresó', type: 'datetime' },
          { key: 'checkedOutAt', header: 'Salió', type: 'datetime' },
          { key: 'vehiclePlate', header: 'Placa' },
          { key: 'vehicleType', header: 'Vehículo', labels: VEHICLE_TYPES },
          { key: 'companionsCount', header: 'Acompañantes', type: 'number' },
          { key: 'deniedReason', header: 'Motivo del rechazo' },
          { key: 'notes', header: 'Observaciones' },
        ],
      },
    ],
    // Imagen del QR para compartir con el visitante (el código en texto va dentro del panel).
    detailPanels: [VisitQrPanelComponent],
    detailTables: [
      {
        title: 'Acompañantes',
        rows: (r) => r.visitCompanions,
        columns: [
          { key: 'fullName', header: 'Nombre' },
          { key: 'documentNumber', header: 'Documento' },
        ],
        emptyMessage: 'Sin acompañantes registrados.',
      },
    ],
    actions: [
      checkIn,
      checkOut,
      {
        key: 'deny',
        label: 'Rechazar',
        icon: 'block',
        scope: 'row',
        tone: 'danger',
        permission: STAFF,
        visible: (r) => WAITING_VISIT.includes(r.status),
        form: reasonForm('Motivo', 3),
        formTitle: 'Rechazar visita',
        submitLabel: 'Rechazar',
        request: (r, body) => ({ method: 'post', path: `/visits/${r.id}/deny`, body }),
        successMessage: () => 'Visita rechazada',
      },
      {
        key: 'cancel',
        label: 'Cancelar visita',
        icon: 'event_busy',
        scope: 'row',
        tone: 'danger',
        permission: 'visitors.update',
        visible: (r) => WAITING_VISIT.includes(r.status),
        confirm: () => ({ title: '¿Cancelar la visita?', message: 'La autorización y su código QR dejarán de ser válidos.', confirmLabel: 'Cancelar visita' }),
        request: (r) => ({ method: 'post', path: `/visits/${r.id}/cancel` }),
        successMessage: () => 'Visita cancelada',
      },
    ],
  };

  // ------------------------------------------------------------ Dentro ahora (GET /visits/on-site)
  const onSite: ResourceConfig = {
    endpoint: '/visits/on-site',
    permission: 'visitors',
    permissions: { view: STAFF },
    icon: 'groups',
    basePath: `${base}/dentro`,
    tabs,
    labels: { singular: 'visitante dentro', plural: 'Visitantes dentro', withArticle: 'el visitante', create: '' },
    searchable: false,
    creatable: false,
    editable: false,
    deletable: false,
    emptyMessage: 'No hay visitantes dentro del conjunto en este momento.',
    exportName: 'visitantes-dentro',
    rowLink: (r) => [visitsPath, r.id],
    columns: [
      { key: 'visitor.fullName', header: 'Visitante', primary: true },
      { key: 'visitor.documentNumber', header: 'Documento', hideOnMobile: true },
      { key: 'unit.code', header: 'Destino' },
      { key: 'visitType', header: 'Tipo', labels: VISIT_TYPES, hideOnMobile: true },
      { key: 'checkedInAt', header: 'Ingresó', type: 'datetime' },
      { key: 'vehiclePlate', header: 'Placa' },
    ],
    form: [],
    title: (r) => r.visitor?.fullName ?? 'Visitante',
    actions: [checkOut],
  };

  // ------------------------------------------------------------ Directorio de visitantes y lista negra
  const visitors: ResourceConfig = {
    endpoint: '/visitors',
    permission: 'visitors',
    permissions: { view: STAFF, create: STAFF, update: STAFF, delete: 'platform.manage' },
    icon: 'contacts',
    basePath: `${base}/directorio`,
    tabs,
    labels: { singular: 'visitante', plural: 'Directorio de visitantes', withArticle: 'el visitante', create: 'Nuevo visitante' },
    searchPlaceholder: 'Buscar por nombre, documento o empresa',
    emptyMessage: 'Cada persona que visita el conjunto queda aquí con su historial. Desde aquí se gestiona la lista negra.',
    exportName: 'visitantes',
    defaultSort: { field: 'fullName', direction: 'asc' },
    deletable: false,
    columns: [
      { key: 'fullName', header: 'Nombre', sortable: true, primary: true },
      { key: 'documentNumber', header: 'Documento' },
      { key: 'companyName', header: 'Empresa', hideOnMobile: true },
      { key: 'visitCount', header: 'Visitas', type: 'number', sortable: true, hideOnMobile: true },
      { key: 'lastVisitAt', header: 'Última visita', type: 'datetime', sortable: true },
      { key: 'state', header: 'Estado', type: 'status', value: (r: any) => (r.isBlocked ? 'blocked' : 'active') },
    ],
    filters: [
      { key: 'isBlocked', label: 'Lista negra', type: 'boolean', options: [{ value: true, label: 'Vetados' }, { value: false, label: 'Sin veto' }] },
    ],
    form: [
      {
        title: 'Visitante',
        fields: [
          { key: 'documentType', label: 'Tipo de documento', type: 'select', options: optionsOf(DOCUMENT_TYPES), default: 'CC' },
          { key: 'documentNumber', label: 'Número de documento', type: 'text', required: true, minLength: 3, maxLength: 30 },
          { key: 'fullName', label: 'Nombre completo', type: 'text', required: true, minLength: 2, maxLength: 200 },
          { key: 'phone', label: 'Celular', type: 'tel', maxLength: 30 },
          { key: 'email', label: 'Correo', type: 'email', maxLength: 254 },
          { key: 'companyName', label: 'Empresa', type: 'text', maxLength: 150 },
        ],
      },
    ],
    title: (r) => r.fullName,
    subtitle: (r) => `${DOCUMENT_TYPES[r.documentType] ?? r.documentType ?? ''} ${r.documentNumber ?? ''}`.trim(),
    status: (r) => (r.isBlocked ? 'blocked' : 'active'),
    detail: [
      {
        title: 'Datos',
        fields: [
          { key: 'phone', header: 'Celular' },
          { key: 'email', header: 'Correo' },
          { key: 'companyName', header: 'Empresa' },
          { key: 'visitCount', header: 'Visitas', type: 'number' },
          { key: 'lastVisitAt', header: 'Última visita', type: 'datetime' },
        ],
      },
      {
        title: 'Lista negra',
        fields: [
          { key: 'blockedReason', header: 'Motivo' },
          { key: 'blockedUntil', header: 'Hasta', type: 'date' },
        ],
      },
    ],
    actions: [
      {
        key: 'block',
        label: 'Vetar',
        icon: 'block',
        scope: 'row',
        tone: 'danger',
        permission: 'access.update',
        visible: (r) => !r.isBlocked,
        formTitle: 'Agregar a la lista negra',
        submitLabel: 'Vetar visitante',
        form: [
          {
            title: 'Veto',
            description: 'Un visitante vetado no puede ser preautorizado y, si intenta ingresar, se deniega el acceso y se genera una alerta.',
            fields: [
              { key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 5, maxLength: 500, full: true },
              { key: 'until', label: 'Vetado hasta', type: 'date', hint: 'Vacío = indefinido' },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/visitors/${r.id}/block`, body }),
        successMessage: () => 'Visitante agregado a la lista negra',
      },
      {
        key: 'unblock',
        label: 'Quitar veto',
        icon: 'lock_open',
        scope: 'row',
        permission: 'access.update',
        visible: (r) => !!r.isBlocked,
        confirm: (r) => ({ title: `¿Quitar el veto a ${r.fullName}?`, message: 'Podrá volver a ser autorizado e ingresar al conjunto.' }),
        request: (r) => ({ method: 'post', path: `/visitors/${r.id}/unblock` }),
        successMessage: () => 'Veto retirado',
      },
    ],
  };

  // ------------------------------------------------------------ Historial (GET /access-events, solo lectura)
  const events: ResourceConfig = {
    endpoint: '/access-events',
    permission: 'access',
    icon: 'history',
    basePath: `${base}/historial`,
    tabs,
    labels: { singular: 'evento', plural: 'Historial de accesos', withArticle: 'el evento', create: '' },
    searchable: false,
    creatable: false,
    editable: false,
    deletable: false,
    rowLink: null,
    emptyMessage: 'Las entradas y salidas registradas en portería aparecen aquí.',
    exportName: 'historial-accesos',
    columns: [
      { key: 'occurredAt', header: 'Fecha y hora', type: 'datetime', primary: true },
      { key: 'direction', header: 'Movimiento', labels: ACCESS_DIRECTIONS },
      { key: 'result', header: 'Resultado', type: 'status', statusDomain: 'access' },
      { key: 'subjectType', header: 'Quién', labels: ACCESS_SUBJECTS, hideOnMobile: true },
      { key: 'visitor.fullName', header: 'Visitante' },
      { key: 'unit.code', header: 'Inmueble' },
      { key: 'plate', header: 'Placa', hideOnMobile: true },
      { key: 'accessPoint.name', header: 'Punto', hideOnMobile: true },
      { key: 'method', header: 'Medio', labels: ACCESS_METHODS, hideOnMobile: true },
    ],
    filters: [
      { key: 'from', label: 'Desde', type: 'date' },
      { key: 'to', label: 'Hasta', type: 'date' },
      { key: 'direction', label: 'Movimiento', type: 'select', options: optionsOf(ACCESS_DIRECTIONS) },
      { key: 'result', label: 'Resultado', type: 'select', options: [{ value: 'granted', label: 'Permitido' }, { value: 'denied', label: 'Denegado' }] },
      { key: 'subjectType', label: 'Quién', type: 'select', options: optionsOf(ACCESS_SUBJECTS) },
      { key: 'accessPointId', label: 'Punto', type: 'relation', relation: ACCESS_POINTS_SOURCE },
    ],
    form: [],
    title: (r) => r.visitor?.fullName ?? r.plate ?? 'Evento',
  };

  // ------------------------------------------------------------ Alertas (sin GET /:id: se gestionan desde el listado)
  const alerts: ResourceConfig = {
    endpoint: '/access-alerts',
    permission: 'access',
    icon: 'notification_important',
    basePath: `${base}/alertas`,
    tabs,
    labels: { singular: 'alerta', plural: 'Alertas', withArticle: 'la alerta', create: 'Reportar alerta' },
    searchable: false,
    editable: false,
    deletable: false,
    rowLink: null,
    emptyMessage: 'Sin alertas. Las de visitantes vetados o autorizaciones vencidas se generan solas; también puedes reportar una.',
    exportName: 'alertas-porteria',
    columns: [
      { key: 'triggeredAt', header: 'Fecha', type: 'datetime', sortable: true, primary: true },
      { key: 'alertType', header: 'Tipo', labels: ALERT_TYPES },
      { key: 'severity', header: 'Severidad', type: 'status', statusDomain: 'severity', sortable: true },
      { key: 'message', header: 'Detalle', hideOnMobile: true },
      { key: 'unit.code', header: 'Inmueble', hideOnMobile: true },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'alert' },
    ],
    filters: [
      {
        key: 'status',
        label: 'Estado',
        type: 'select',
        options: optionsOf({ open: 'Abiertas', acknowledged: 'En atención', resolved: 'Resueltas', dismissed: 'Descartadas' }),
      },
      { key: 'severity', label: 'Severidad', type: 'select', options: optionsOf(ALERT_SEVERITIES) },
      { key: 'alertType', label: 'Tipo', type: 'select', options: optionsOf(ALERT_TYPES) },
    ],
    form: [
      {
        title: 'Alerta',
        fields: [
          { key: 'alertType', label: 'Tipo', type: 'select', options: optionsOf(ALERT_TYPES), required: true },
          { key: 'severity', label: 'Severidad', type: 'select', options: optionsOf(ALERT_SEVERITIES), default: 'medium', required: true },
          { key: 'message', label: 'Qué pasó', type: 'textarea', required: true, minLength: 3, maxLength: 1000, full: true },
          { key: 'accessPointId', label: 'Punto de acceso', type: 'relation', relation: ACCESS_POINTS_SOURCE },
          { key: 'unitId', label: 'Inmueble relacionado', type: 'relation', relation: UNITS_SOURCE },
          { key: 'plate', label: 'Placa', type: 'text', maxLength: 15 },
        ],
      },
    ],
    title: (r) => ALERT_TYPES[r.alertType] ?? 'Alerta',
    actions: [
      {
        key: 'acknowledge',
    inList: true,
        label: 'Atender',
        icon: 'front_hand',
        scope: 'row',
        permission: 'access.update',
        visible: (r) => r.status === 'open',
        request: (r) => ({ method: 'post', path: `/access-alerts/${r.id}/acknowledge` }),
        successMessage: () => 'Alerta en atención',
      },
      {
        key: 'resolve',
    inList: true,
        label: 'Cerrar',
        icon: 'task_alt',
        scope: 'row',
        tone: 'primary',
        permission: 'access.update',
        visible: (r) => r.status === 'open' || r.status === 'acknowledged',
        formTitle: 'Cerrar alerta',
        submitLabel: 'Cerrar alerta',
        form: [
          {
            title: 'Cierre',
            fields: [
              { key: 'notes', label: 'Qué se hizo', type: 'textarea', required: true, minLength: 3, maxLength: 1000, full: true },
              { key: 'dismissed', label: 'Descartar (falsa alarma)', type: 'boolean', default: false, full: true },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/access-alerts/${r.id}/resolve`, body }),
        successMessage: (res) => (res?.status === 'dismissed' ? 'Alerta descartada' : 'Alerta resuelta'),
      },
    ],
  };

  // ------------------------------------------------------------ Puntos de acceso
  const accessPoints: ResourceConfig = {
    endpoint: '/access-points',
    permission: 'access',
    icon: 'door_front',
    basePath: `${base}/puntos`,
    tabs,
    labels: { singular: 'punto de acceso', plural: 'Puntos de acceso', withArticle: 'el punto de acceso', create: 'Nuevo punto de acceso' },
    searchPlaceholder: 'Buscar por código o nombre',
    emptyMessage: 'Registra las porterías, accesos peatonales y vehiculares para saber por dónde entra y sale cada persona.',
    exportName: 'puntos-de-acceso',
    defaultSort: { field: 'code', direction: 'asc' },
    columns: [
      { key: 'code', header: 'Código', sortable: true, primary: true },
      { key: 'name', header: 'Nombre', sortable: true },
      { key: 'accessPointType', header: 'Tipo', labels: ACCESS_POINT_TYPES },
      { key: 'locationDescription', header: 'Ubicación', hideOnMobile: true },
      { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
    ],
    filters: [{ key: 'accessPointType', label: 'Tipo', type: 'select', options: optionsOf(ACCESS_POINT_TYPES) }, ACTIVE_FILTER],
    form: [
      {
        title: 'Punto de acceso',
        fields: [
          { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. P1', hint: 'Se guarda en mayúsculas' },
          { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 120, placeholder: 'Ej. Portería principal' },
          { key: 'accessPointType', label: 'Tipo', type: 'select', options: optionsOf(ACCESS_POINT_TYPES), default: 'main_gate' },
          { key: 'buildingId', label: 'Torre / bloque', type: 'relation', relation: BUILDINGS_SOURCE },
          { key: 'locationDescription', label: 'Ubicación', type: 'text', maxLength: 255, full: true },
          { key: 'isActive', label: 'Activo', type: 'boolean', default: true },
        ],
      },
    ],
    title: (r) => r.name,
    subtitle: (r) => [r.code, ACCESS_POINT_TYPES[r.accessPointType]].filter(Boolean).join(' · '),
    status: activeStatus,
    detail: [
      {
        title: 'Punto de acceso',
        fields: [
          { key: 'code', header: 'Código' },
          { key: 'accessPointType', header: 'Tipo', labels: ACCESS_POINT_TYPES },
          { key: 'locationDescription', header: 'Ubicación' },
        ],
      },
    ],
  };

  return { tabs, visits, onSite, visitors, events, alerts, accessPoints };
}
