import { ACTIVE_FILTER, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { BUILDINGS_SOURCE, COMMON_AREAS_SOURCE, FEE_CONCEPTS_SOURCE, PERSONS_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import {
  AREA_STATUSES, AREA_TYPES, DAMAGE_STATUSES, DOCUMENT_TYPES, RATINGS, RESERVATION_STATUSES,
} from '../../shared/catalogs/labels';
import { formatMoney } from '../../shared/format/format';
import { AreaAvailabilityPanelComponent } from './components/area-availability-panel/area-availability-panel.component';
import { AreaBlackoutsPanelComponent } from './components/area-blackouts-panel/area-blackouts-panel.component';
import { AreaRulesPanelComponent } from './components/area-rules-panel/area-rules-panel.component';

export const COMMON_AREAS_BASE = '/admin/zonas-comunes';
const BASE = COMMON_AREAS_BASE;
const STAFF = 'reservations.approve';
/** Residente sobre sus viviendas, o personal (authorize('reservations.create', 'reservations.update')). */
const MINE = ['reservations.create', 'reservations.update'];
const OPEN_DAMAGE = ['reported', 'assessed'];

export const COMMON_AREAS_TABS: ResourceTab[] = [
  { label: 'Zonas', link: BASE, permission: 'common_areas.view', exact: true },
  { label: 'Reservas', link: `${BASE}/reservas`, permission: 'reservations.view' },
  { label: 'Agenda', link: `${BASE}/agenda`, permission: 'reservations.view' },
];

// ---------------------------------------------------------------- Zonas

/** Zonas comunes (backend: /common-areas · commonAreas.validator.js). */
export const COMMON_AREAS_RESOURCE: ResourceConfig = {
  endpoint: '/common-areas',
  permission: 'common_areas',
  icon: 'deck',
  basePath: BASE,
  tabs: COMMON_AREAS_TABS,
  labels: { singular: 'zona común', plural: 'Zonas comunes', withArticle: 'la zona', create: 'Nueva zona' },
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Registra el salón social, la piscina, el gimnasio y demás zonas, con sus horarios y reglas de reserva.',
  exportName: 'zonas-comunes',
  defaultSort: { field: 'name', direction: 'asc' },

  columns: [
    { key: 'name', header: 'Nombre', sortable: true, primary: true },
    { key: 'code', header: 'Código', sortable: true, hideOnMobile: true },
    { key: 'areaType', header: 'Tipo', labels: AREA_TYPES },
    { key: 'capacityMax', header: 'Aforo', type: 'number', hideOnMobile: true },
    { key: 'booking', header: 'Reserva', value: (r: any) => (!r.requiresReservation ? 'Uso libre' : r.requiresApproval ? 'Con aprobación' : 'Automática') },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'area' },
  ],
  filters: [
    { key: 'areaType', label: 'Tipo', type: 'select', options: optionsOf(AREA_TYPES) },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(AREA_STATUSES) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Zona',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. SALON', hint: 'Se guarda en mayúsculas' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150, placeholder: 'Ej. Salón social' },
        { key: 'areaType', label: 'Tipo', type: 'select', options: optionsOf(AREA_TYPES), required: true, default: 'social_hall' },
        { key: 'status', label: 'Estado', type: 'select', options: optionsOf(AREA_STATUSES), default: 'available' },
        { key: 'buildingId', label: 'Torre / bloque', type: 'relation', relation: BUILDINGS_SOURCE },
        { key: 'capacityMax', label: 'Aforo máximo', type: 'number', min: 1, max: 100000, suffix: 'personas' },
        { key: 'locationDescription', label: 'Ubicación', type: 'text', maxLength: 255, full: true },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 4000, full: true },
        { key: 'rules', label: 'Reglamento de uso', type: 'textarea', maxLength: 10000, full: true, hint: 'Los residentes lo ven al reservar' },
      ],
    },
    {
      title: 'Reservas',
      fields: [
        { key: 'requiresReservation', label: 'Requiere reserva (si no, es de uso libre)', type: 'boolean', default: true, full: true },
        { key: 'requiresApproval', label: 'La administración aprueba cada reserva', help: 'Si está activo, cada reserva queda "por aprobar" hasta que la administración la confirme. Si no, se confirma sola cuando hay cupo.', type: 'boolean', default: false, visibleWhen: (v) => !!v['requiresReservation'] },
        {
          key: 'allowsConcurrentBookings',
          label: 'Varias reservas a la vez (controla aforo, como el gimnasio)',
          type: 'boolean',
          default: false,
          visibleWhen: (v) => !!v['requiresReservation'],
        },
        { key: 'blockIfOverdue', label: 'No permitir reservar con cartera vencida', help: 'Si está activo, los inmuebles con facturas vencidas sin pagar no pueden reservar esta zona hasta ponerse al día.', type: 'boolean', default: true, visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'slotMinutes', label: 'Bloques de', help: 'Cada cuánto puede empezar una reserva. Con 60 minutos se reserva de 8:00 a 9:00, de 9:00 a 10:00, etc.', type: 'number', min: 5, max: 1440, suffix: 'min', visibleWhen: (v) => !!v['requiresReservation'], hint: 'Ej. 60: reservas por horas completas' },
        { key: 'minBookingMinutes', label: 'Duración mínima', type: 'number', min: 5, max: 1440, suffix: 'min', visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'maxBookingMinutes', label: 'Duración máxima', type: 'number', min: 5, max: 10080, suffix: 'min', visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'minAdvanceHours', label: 'Antelación mínima', help: 'Con cuánto tiempo de anticipación, como mínimo, hay que reservar. Con 24 horas no se puede reservar para dentro de 2 horas.', type: 'number', min: 0, max: 8760, suffix: 'horas', default: 0, visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'maxAdvanceDays', label: 'Reservar hasta', help: 'Con cuántos días de anticipación, como máximo, se puede reservar.', type: 'number', min: 1, max: 730, suffix: 'días antes', default: 60, visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'maxReservationsPerUnitMonth', label: 'Máximo por inmueble al mes', help: 'Límite de reservas de esta zona para cada inmueble en el mes, para que todos tengan oportunidad.', type: 'number', min: 1, max: 100, visibleWhen: (v) => !!v['requiresReservation'] },
        { key: 'cancellationDeadlineHours', label: 'Cancelar hasta', help: 'Hasta cuántas horas antes del inicio el residente puede cancelar su reserva desde la app.', type: 'number', min: 0, max: 720, suffix: 'horas antes', default: 24, visibleWhen: (v) => !!v['requiresReservation'] },
      ],
    },
    {
      title: 'Cobros',
      description: 'La tarifa se factura al inmueble al aprobar la reserva; el depósito se controla en cada reserva.',
      fields: [
        { key: 'reservationFee', label: 'Tarifa de la reserva', help: 'Lo que paga el residente por usar la zona. Déjalo en 0 si es gratis.', type: 'decimal', min: 0, suffix: '$', default: 0 },
        { key: 'depositAmount', label: 'Depósito de garantía', help: 'Dinero que se cobra como garantía por si hay daños durante el uso de la zona. Déjalo en 0 si no se pide.', type: 'decimal', min: 0, suffix: '$', default: 0 },
        { key: 'feeConceptId', label: 'Concepto de cobro', type: 'relation', relation: FEE_CONCEPTS_SOURCE, hint: 'Con qué concepto se factura la tarifa' },
        { key: 'isActive', label: 'Zona activa', type: 'boolean', default: true },
      ],
    },
  ],

  title: (r) => r.name,
  subtitle: (r) => [r.code, AREA_TYPES[r.areaType], r.capacityMax ? `aforo ${r.capacityMax}` : null].filter(Boolean).join(' · '),
  status: (r) => r.status,
  statusDomain: 'area',
  detail: [
    {
      title: 'Zona',
      fields: [
        { key: 'locationDescription', header: 'Ubicación' },
        { key: 'description', header: 'Descripción' },
        { key: 'rules', header: 'Reglamento' },
      ],
    },
    {
      title: 'Reservas',
      fields: [
        { key: 'requiresReservation', header: 'Requiere reserva', type: 'boolean' },
        { key: 'requiresApproval', header: 'Con aprobación', type: 'boolean' },
        { key: 'allowsConcurrentBookings', header: 'Reservas simultáneas', type: 'boolean' },
        { key: 'slotMinutes', header: 'Bloques', type: 'number', suffix: ' min' },
        { key: 'minAdvanceHours', header: 'Antelación mínima', type: 'number', suffix: ' h' },
        { key: 'maxAdvanceDays', header: 'Reservar hasta', type: 'number', suffix: ' días' },
        { key: 'cancellationDeadlineHours', header: 'Cancelar hasta', type: 'number', suffix: ' h antes' },
      ],
    },
    {
      title: 'Cobros',
      fields: [
        { key: 'reservationFee', header: 'Tarifa', type: 'money' },
        { key: 'depositAmount', header: 'Depósito', type: 'money' },
        { key: 'blockIfOverdue', header: 'Bloquea con mora', type: 'boolean' },
      ],
    },
  ],
  detailPanels: [
    { component: AreaAvailabilityPanelComponent, permission: 'common_areas.view' },
    AreaRulesPanelComponent,
    AreaBlackoutsPanelComponent,
  ],
};

// ---------------------------------------------------------------- Reservas

const depositForm: FormSection[] = [
  {
    title: 'Depósito',
    fields: [
      {
        key: 'status',
        label: 'Qué pasó con el depósito',
        type: 'select',
        required: true,
        options: optionsOf({ refunded: 'Se devolvió completo', partially_refunded: 'Se devolvió una parte', retained: 'Se retuvo' }),
      },
    ],
  },
];

/** Reservas (backend: /reservations · reservations.service.js). No se editan ni eliminan: cambian de estado. */
export const RESERVATIONS_RESOURCE: ResourceConfig = {
  endpoint: '/reservations',
  permission: 'reservations',
  icon: 'event',
  basePath: `${BASE}/reservas`,
  tabs: COMMON_AREAS_TABS,
  labels: { singular: 'reserva', plural: 'Reservas', withArticle: 'la reserva', create: 'Nueva reserva' },
  searchPlaceholder: 'Buscar por número o motivo',
  emptyMessage: 'Las reservas de los residentes aparecen aquí; las que requieren aprobación quedan "por aprobar".',
  exportName: 'reservas',
  defaultSort: { field: 'startsAt', direction: 'desc' },
  editable: false,
  deletable: false,

  columns: [
    { key: 'reservationNumber', header: 'Número', sortable: true, primary: true },
    { key: 'commonArea.name', header: 'Zona' },
    { key: 'unit.code', header: 'Inmueble' },
    { key: 'startsAt', header: 'Inicio', type: 'datetime', sortable: true },
    { key: 'endsAt', header: 'Fin', type: 'datetime', hideOnMobile: true },
    { key: 'attendeesCount', header: 'Asistentes', type: 'number', hideOnMobile: true },
    { key: 'depositStatus', header: 'Depósito', type: 'status', statusDomain: 'deposit', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'reservation' },
  ],
  filters: [
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
    { key: 'commonAreaId', label: 'Zona', type: 'relation', relation: COMMON_AREAS_SOURCE },
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(RESERVATION_STATUSES) },
  ],

  form: [
    {
      title: 'Reserva',
      description: 'Se validan horario, antelación, aforo, cierres y cartera según las reglas de la zona. Consulta la disponibilidad en el detalle de la zona.',
      fields: [
        { key: 'commonAreaId', label: 'Zona', type: 'relation', relation: COMMON_AREAS_SOURCE, required: true },
        { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, required: true },
        { key: 'requestedByPersonId', label: 'A nombre de', type: 'relation', relation: PERSONS_SOURCE, permission: STAFF, hint: 'Residente que hace la reserva' },
        { key: 'startsAt', label: 'Inicio', type: 'datetime', required: true },
        { key: 'endsAt', label: 'Fin', type: 'datetime', required: true },
        { key: 'attendeesCount', label: 'Asistentes', type: 'number', min: 1, max: 100000, default: 1, required: true },
        { key: 'purpose', label: 'Motivo', type: 'text', maxLength: 255, placeholder: 'Ej. Cumpleaños' },
        { key: 'notes', label: 'Observaciones', type: 'textarea', maxLength: 1000, full: true },
      ],
    },
  ],

  title: (r) => `Reserva ${r.reservationNumber}`,
  subtitle: (r) => [r.commonArea?.name, r.unit?.code].filter(Boolean).join(' · ') || null,
  status: (r) => r.status,
  statusDomain: 'reservation',
  detail: [
    {
      title: 'Reserva',
      fields: [
        { key: 'commonArea.name', header: 'Zona' },
        { key: 'unit.code', header: 'Inmueble' },
        { key: 'startsAt', header: 'Inicio', type: 'datetime' },
        { key: 'endsAt', header: 'Fin', type: 'datetime' },
        { key: 'attendeesCount', header: 'Asistentes', type: 'number' },
        { key: 'purpose', header: 'Motivo' },
        { key: 'notes', header: 'Observaciones' },
      ],
    },
    {
      title: 'Cobros',
      fields: [
        { key: 'feeAmount', header: 'Tarifa', type: 'money' },
        { key: 'depositAmount', header: 'Depósito', type: 'money' },
        { key: 'depositStatus', header: 'Estado del depósito', type: 'status', statusDomain: 'deposit' },
      ],
    },
    {
      title: 'Seguimiento',
      fields: [
        { key: 'approvedAt', header: 'Aprobada / revisada', type: 'datetime' },
        { key: 'rejectionReason', header: 'Motivo del rechazo' },
        { key: 'cancelledAt', header: 'Cancelada', type: 'datetime' },
        { key: 'cancellationReason', header: 'Motivo de la cancelación' },
        { key: 'checkedInAt', header: 'Inicio de uso', type: 'datetime' },
        { key: 'checkedOutAt', header: 'Fin de uso', type: 'datetime' },
        { key: 'rating', header: 'Calificación', value: (r: any) => (r.rating ? RATINGS[r.rating] : null) },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Invitados',
      rows: (r) => r.reservationGuests,
      columns: [
        { key: 'fullName', header: 'Nombre' },
        { key: 'documentType', header: 'Documento', labels: DOCUMENT_TYPES },
        { key: 'documentNumber', header: 'Número' },
      ],
      emptyMessage: 'Sin lista de invitados.',
    },
    {
      title: 'Daños',
      rows: (r) => r.reservationDamages,
      columns: [
        { key: 'description', header: 'Descripción' },
        { key: 'estimatedCost', header: 'Estimado', type: 'money' },
        { key: 'chargedAmount', header: 'Cobrado', type: 'money' },
        { key: 'status', header: 'Estado', labels: DAMAGE_STATUSES },
      ],
      emptyMessage: 'Sin daños reportados.',
    },
  ],

  actions: [
    {
      key: 'approve',
      label: 'Aprobar',
      icon: 'check_circle',
      scope: 'row',
      tone: 'primary',
      inList: true,
      permission: STAFF,
      visible: (r) => r.status === 'pending',
      confirm: (r) => ({ title: `¿Aprobar la reserva ${r.reservationNumber}?`, message: 'Si la zona tiene tarifa, se factura al inmueble.' }),
      request: (r) => ({ method: 'post', path: `/reservations/${r.id}/approve` }),
      successMessage: () => 'Reserva aprobada',
    },
    {
      key: 'reject',
      label: 'Rechazar',
      icon: 'block',
      scope: 'row',
      tone: 'danger',
      permission: STAFF,
      visible: (r) => r.status === 'pending',
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 5, maxLength: 500, full: true }] }],
      formTitle: 'Rechazar reserva',
      submitLabel: 'Rechazar',
      request: (r, body) => ({ method: 'post', path: `/reservations/${r.id}/reject`, body }),
      successMessage: () => 'Reserva rechazada',
    },
    {
      key: 'check-in',
      label: 'Iniciar uso',
      icon: 'login',
      scope: 'row',
      inList: true,
      permission: STAFF,
      visible: (r) => r.status === 'approved',
      request: (r) => ({ method: 'post', path: `/reservations/${r.id}/check-in` }),
      successMessage: () => 'Uso iniciado',
    },
    {
      key: 'check-out',
      label: 'Finalizar uso',
      icon: 'logout',
      scope: 'row',
      inList: true,
      permission: STAFF,
      visible: (r) => r.status === 'in_use',
      request: (r) => ({ method: 'post', path: `/reservations/${r.id}/check-out` }),
      successMessage: () => 'Uso finalizado',
    },
    {
      key: 'guests',
      label: 'Invitados',
      icon: 'group_add',
      scope: 'row',
      permission: MINE,
      visible: (r) => ['pending', 'approved'].includes(r.status),
      formTitle: 'Lista de invitados',
      submitLabel: 'Guardar lista',
      initial: (r) => ({ guests: r.reservationGuests ?? [] }),
      form: [
        {
          title: 'Invitados',
          description: 'La portería usa esta lista para dejar ingresar a los invitados del evento.',
          fields: [
            {
              key: 'guests',
              label: 'Invitados',
              type: 'array',
              maxItems: 500,
              addLabel: 'Agregar invitado',
              full: true,
              summary: (items) => `${items.length} invitado(s)`,
              itemFields: [
                { key: 'fullName', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 200 },
                { key: 'documentType', label: 'Tipo de documento', type: 'select', options: optionsOf(DOCUMENT_TYPES) },
                { key: 'documentNumber', label: 'Documento', type: 'text', maxLength: 30 },
              ],
            },
          ],
        },
      ],
      request: (r, body) => ({ method: 'put', path: `/reservations/${r.id}/guests`, body: { guests: body['guests'] ?? [] } }),
      successMessage: () => 'Lista de invitados guardada',
    },
    {
      key: 'deposit-paid',
      label: 'Depósito recibido',
      icon: 'savings',
      scope: 'row',
      permission: STAFF,
      visible: (r) => r.depositStatus === 'pending' && !['rejected', 'cancelled'].includes(r.status),
      confirm: (r) => ({ title: '¿Registrar el depósito como recibido?', message: `Depósito de ${formatMoney(r.depositAmount)}.` }),
      request: (r) => ({ method: 'post', path: `/reservations/${r.id}/deposit`, body: { status: 'paid' } }),
      successMessage: () => 'Depósito registrado',
    },
    {
      key: 'deposit-settle',
      label: 'Liquidar depósito',
      icon: 'account_balance',
      scope: 'row',
      permission: STAFF,
      visible: (r) => r.depositStatus === 'paid' && ['completed', 'cancelled', 'rejected', 'no_show'].includes(r.status),
      form: depositForm,
      formTitle: 'Liquidar depósito',
      submitLabel: 'Guardar',
      request: (r, body) => ({ method: 'post', path: `/reservations/${r.id}/deposit`, body }),
      successMessage: () => 'Depósito liquidado',
    },
    {
      key: 'damage',
      label: 'Reportar daño',
      icon: 'report',
      scope: 'row',
      permission: STAFF,
      visible: (r) => ['in_use', 'completed'].includes(r.status),
      form: [
        {
          title: 'Daño',
          fields: [
            { key: 'description', label: 'Qué se dañó', type: 'textarea', required: true, minLength: 5, maxLength: 2000, full: true },
            { key: 'estimatedCost', label: 'Costo estimado', type: 'decimal', min: 0, suffix: '$' },
          ],
        },
      ],
      formTitle: 'Reportar daño',
      submitLabel: 'Reportar',
      request: (r, body) => ({ method: 'post', path: `/reservations/${r.id}/damages`, body }),
      successMessage: () => 'Daño reportado',
    },
    {
      key: 'resolve-damage',
      label: 'Resolver daño',
      icon: 'gavel',
      scope: 'row',
      permission: STAFF,
      visible: (r) => (r.reservationDamages ?? []).some((d: any) => OPEN_DAMAGE.includes(d.status)),
      form: (r) => [
        {
          title: 'Resolución',
          fields: [
            {
              key: 'damageId',
              label: 'Daño',
              type: 'select',
              required: true,
              options: (r.reservationDamages ?? [])
                .filter((d: any) => OPEN_DAMAGE.includes(d.status))
                .map((d: any) => ({ value: d.id, label: d.description.length > 60 ? `${d.description.slice(0, 60)}…` : d.description })),
            },
            {
              key: 'action',
              label: 'Decisión',
              type: 'select',
              required: true,
              options: optionsOf({ charge: 'Cobrar al inmueble (factura)', retain_deposit: 'Descontar del depósito', waive: 'Condonar' }),
            },
            { key: 'chargedAmount', label: 'Valor a cobrar', type: 'decimal', min: 1, suffix: '$', visibleWhen: (v) => v['action'] === 'charge', requiredWhen: (v) => v['action'] === 'charge' },
            { key: 'finalCost', label: 'Costo final', type: 'decimal', min: 0, suffix: '$' },
          ],
        },
      ],
      formTitle: 'Resolver daño',
      submitLabel: 'Guardar',
      request: (r, body) => {
        const { damageId, ...rest } = body;
        return { method: 'post', path: `/reservations/${r.id}/damages/${damageId}/resolve`, body: rest };
      },
      successMessage: () => 'Daño resuelto',
    },
    {
      key: 'rate',
      label: 'Calificar',
      icon: 'star',
      scope: 'row',
      permission: MINE,
      visible: (r, ctx) => r.status === 'completed' && !r.rating && !ctx?.can(STAFF),
      form: [{ title: 'Calificación', fields: [{ key: 'rating', label: '¿Cómo estuvo la zona?', type: 'select', required: true, options: optionsOf(RATINGS) }] }],
      formTitle: 'Calificar',
      submitLabel: 'Enviar',
      request: (r, body) => ({ method: 'post', path: `/reservations/${r.id}/rate`, body: { rating: Number(body['rating']) } }),
      successMessage: () => '¡Gracias por tu calificación!',
    },
    {
      key: 'cancel',
      label: 'Cancelar reserva',
      icon: 'event_busy',
      scope: 'row',
      tone: 'danger',
      permission: MINE,
      visible: (r) => ['pending', 'approved'].includes(r.status),
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
      formTitle: 'Cancelar reserva',
      submitLabel: 'Cancelar reserva',
      request: (r, body) => ({ method: 'post', path: `/reservations/${r.id}/cancel`, body }),
      successMessage: () => 'Reserva cancelada',
    },
  ],
};
