import { FieldDef, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import {
  ASSETS_SOURCE,
  BUILDINGS_SOURCE,
  COMMON_AREAS_SOURCE,
  EMPLOYEES_SOURCE,
  MAINTENANCE_CATEGORIES_SOURCE,
  PERSONS_SOURCE,
  PROVIDERS_SOURCE,
  UNITS_SOURCE,
} from '../../shared/catalogs/relations';
import {
  ASSET_STATUSES,
  ASSIGNEE_ROLES,
  INTERVAL_UNITS,
  MAINTENANCE_REQUEST_STATUSES,
  PRIORITIES,
  RATINGS,
  WORK_ORDER_STATUSES,
  WORK_ORDER_TYPES,
  activeStatus,
} from '../../shared/catalogs/labels';
import { AssetHistoryPanelComponent } from './components/asset-history-panel/asset-history-panel.component';
import { WorkOrderCostsPanelComponent } from './components/work-order-costs-panel/work-order-costs-panel.component';
import { WorkOrderTasksPanelComponent } from './components/work-order-tasks-panel/work-order-tasks-panel.component';
import { WO_OPEN } from './maintenance.constants';

export { WO_OPEN };

/**
 * Mantenimiento (backend: modules/maintenance). Flujo: solicitud → (aprobar) → orden de trabajo →
 * asignar/programar → iniciar → completar → verificar. Los planes preventivos generan órdenes solos (job) o a mano.
 * Permisos: work_orders.assign = administración; work_orders.update = técnico asignado (solo ve sus órdenes).
 */

export const BASE = '/admin/mantenimiento';
const MANAGER = 'work_orders.assign';
const TECH = 'work_orders.update';

export const MAINTENANCE_TABS: ResourceTab[] = [
  { label: 'Resumen', link: BASE, permission: 'maintenance.view', exact: true },
  { label: 'Solicitudes', link: `${BASE}/solicitudes`, permission: 'maintenance.view' },
  { label: 'Órdenes de trabajo', link: `${BASE}/ordenes`, permission: 'work_orders.view' },
  { label: 'Equipos', link: `${BASE}/equipos`, permission: 'assets.view' },
  { label: 'Planes preventivos', link: `${BASE}/planes`, permission: 'maintenance.view' },
  { label: 'Categorías', link: `${BASE}/categorias`, permission: 'maintenance.view' },
];

const assetLabel = (a: { code?: string; name?: string } | null | undefined) => (a ? [a.code, a.name].filter(Boolean).join(' · ') : null);
const placeOf = (r: any) => r.commonArea?.name ?? r.building?.name ?? (r.unit?.code ? `Inmueble ${r.unit.code}` : null) ?? r.locationDescription ?? null;
const withRating = (body: Record<string, unknown>) => (body['satisfactionRating'] ? { ...body, satisfactionRating: Number(body['satisfactionRating']) } : body);

/** Lista repetible de tareas (checklist): [{ description }]. */
const tasksField = (key: string, label: string): FieldDef => ({
  key,
  label,
  type: 'array',
  full: true,
  maxItems: 100,
  addLabel: 'Agregar tarea',
  itemFields: [{ key: 'description', label: 'Tarea', type: 'text', required: true, maxLength: 255 }],
});

/** Empleados asignados: [{ employeeId, role }] (el primero queda como responsable si nadie lo es). */
const assigneesField: FieldDef = {
  key: 'assignees',
  label: 'Personal asignado',
  type: 'array',
  full: true,
  maxItems: 20,
  addLabel: 'Agregar persona',
  itemFields: [
    { key: 'employeeId', label: 'Empleado', type: 'relation', relation: EMPLOYEES_SOURCE, required: true },
    { key: 'role', label: 'Rol', type: 'select', options: optionsOf(ASSIGNEE_ROLES), default: 'assistant', required: true },
  ],
};

/** Checklist guardado como texto u objeto → filas del formulario. */
export const checklistRows = (items: unknown[] | null | undefined) =>
  (items ?? []).map((t) => (typeof t === 'string' ? { description: t } : { description: (t as { description?: string }).description ?? '' }));

// ---------------------------------------------------------------- Solicitudes

const requestForm: FormSection[] = [
  {
    title: 'Solicitud',
    fields: [
      { key: 'title', label: 'Qué pasa', type: 'text', required: true, minLength: 3, maxLength: 200, full: true, placeholder: 'Ej. Fuga en el baño del salón social' },
      { key: 'description', label: 'Detalle', type: 'textarea', maxLength: 5000, full: true },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: 'medium' },
      { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
    ],
  },
  {
    title: 'Ubicación',
    fields: [
      { key: 'assetId', label: 'Equipo', type: 'relation', relation: ASSETS_SOURCE },
      { key: 'commonAreaId', label: 'Zona común', type: 'relation', relation: COMMON_AREAS_SOURCE },
      { key: 'buildingId', label: 'Torre o bloque', type: 'relation', relation: BUILDINGS_SOURCE },
      { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
      { key: 'locationDescription', label: 'Lugar exacto', type: 'text', maxLength: 255, full: true },
      { key: 'requestedByPersonId', label: 'Reportado por', type: 'relation', relation: PERSONS_SOURCE, hint: 'Vacío: quien registra la solicitud' },
    ],
  },
];

/** Formulario para convertir una solicitud aprobada en orden de trabajo (hereda título, ubicación y prioridad). */
const convertForm = (r: any): FormSection[] => [
  {
    title: 'Orden de trabajo',
    description: 'Hereda el título, la descripción, la ubicación y la prioridad de la solicitud.',
    fields: [
      { key: 'orderType', label: 'Tipo', type: 'select', options: optionsOf(WORK_ORDER_TYPES), default: r.priority === 'emergency' ? 'emergency' : 'corrective' },
      { key: 'scheduledStartAt', label: 'Inicio programado', type: 'datetime' },
      { key: 'scheduledEndAt', label: 'Fin programado', type: 'datetime' },
      { key: 'assignedProviderId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE },
      { key: 'budgetAmount', label: 'Presupuesto', type: 'decimal', min: 0, suffix: '$' },
      assigneesField,
      tasksField('tasks', 'Tareas'),
    ],
  },
];

export const MAINTENANCE_REQUESTS_RESOURCE: ResourceConfig = {
  endpoint: '/maintenance-requests',
  permission: 'maintenance',
  icon: 'report',
  basePath: `${BASE}/solicitudes`,
  tabs: MAINTENANCE_TABS,
  labels: { singular: 'solicitud', plural: 'Solicitudes de mantenimiento', withArticle: 'la solicitud', create: 'Nueva solicitud' },
  searchPlaceholder: 'Buscar por número o título',
  emptyMessage: 'Daños y arreglos reportados. Al aprobarlos se convierten en órdenes de trabajo.',
  exportName: 'solicitudes-mantenimiento',
  defaultSort: { field: 'createdAt', direction: 'desc' },
  columns: [
    { key: 'requestNumber', header: 'Número', sortable: true, primary: true },
    { key: 'title', header: 'Título' },
    { key: 'category.name', header: 'Categoría', hideOnMobile: true },
    { key: 'place', header: 'Ubicación', value: (r: any) => assetLabel(r.asset) ?? r.unit?.code ?? null, hideOnMobile: true },
    { key: 'priority', header: 'Prioridad', type: 'status', sortable: true, hideOnMobile: true },
    { key: 'createdAt', header: 'Reportada', type: 'datetime', sortable: true, hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'mreq', sortable: true },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(MAINTENANCE_REQUEST_STATUSES) },
    { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES) },
    { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
  ],
  form: requestForm,
  editable: (r) => ['open', 'approved'].includes(r.status),
  deletable: (r) => ['open', 'rejected', 'cancelled'].includes(r.status),

  title: (r) => r.title,
  subtitle: (r) => [r.requestNumber, PRIORITIES[r.priority]].filter(Boolean).join(' · '),
  status: (r) => r.status,
  statusDomain: 'mreq',
  detail: [
    {
      title: 'Solicitud',
      fields: [
        { key: 'description', header: 'Detalle' },
        { key: 'category.name', header: 'Categoría' },
        { key: 'priority', header: 'Prioridad', labels: PRIORITIES },
        { key: 'requestedByPerson.fullName', header: 'Reportada por' },
        { key: 'reportedAt', header: 'Reportada', type: 'datetime' },
        { key: 'pqrsRequestId', header: 'Origen', value: (r: any) => (r.pqrsRequestId ? 'PQRS de un residente' : null) },
      ],
    },
    {
      title: 'Ubicación',
      fields: [
        { key: 'asset', header: 'Equipo', value: (r: any) => assetLabel(r.asset), link: (r: any) => (r.asset ? [`${BASE}/equipos`, r.asset.id] : null) },
        { key: 'commonArea.name', header: 'Zona común' },
        { key: 'building.name', header: 'Torre o bloque' },
        { key: 'unit.code', header: 'Inmueble' },
        { key: 'locationDescription', header: 'Lugar exacto' },
      ],
    },
    {
      title: 'Revisión',
      fields: [
        { key: 'reviewedAt', header: 'Revisada', type: 'datetime' },
        { key: 'rejectionReason', header: 'Motivo del rechazo' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Órdenes de trabajo',
      rows: (r) => r.workOrders,
      emptyMessage: 'Aún no tiene órdenes de trabajo.',
      columns: [
        { key: 'orderNumber', header: 'Orden', link: (w: any) => [`${BASE}/ordenes`, w.id] },
        { key: 'status', header: 'Estado', type: 'status', statusDomain: 'wo' },
      ],
    },
  ],
  actions: [
    {
      key: 'approve',
      label: 'Aprobar',
      icon: 'check',
      scope: 'row',
      tone: 'primary',
      inList: true,
      permission: MANAGER,
      visible: (r) => r.status === 'open',
      formTitle: 'Aprobar solicitud',
      submitLabel: 'Aprobar',
      initial: (r) => ({ priority: r.priority }),
      form: [{ title: 'Prioridad', fields: [{ key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES) }] }],
      request: (r, body) => ({ method: 'post', path: `/maintenance-requests/${r.id}/approve`, body: body['priority'] ? body : {} }),
      successMessage: () => 'Solicitud aprobada',
    },
    {
      key: 'convert',
      label: 'Crear orden de trabajo',
      icon: 'assignment_add',
      scope: 'row',
      tone: 'primary',
      permission: MANAGER,
      visible: (r) => r.status === 'approved',
      formTitle: 'Crear orden de trabajo',
      submitLabel: 'Crear orden',
      form: convertForm,
      request: (r, body) => ({ method: 'post', path: `/maintenance-requests/${r.id}/convert`, body }),
      successMessage: (res) => `Orden ${res?.workOrder?.orderNumber ?? ''} creada`.replace('  ', ' '),
    },
    {
      key: 'reject',
      label: 'Rechazar',
      icon: 'block',
      scope: 'row',
      tone: 'danger',
      permission: MANAGER,
      visible: (r) => ['open', 'approved'].includes(r.status),
      formTitle: 'Rechazar solicitud',
      submitLabel: 'Rechazar',
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
      request: (r, body) => ({ method: 'post', path: `/maintenance-requests/${r.id}/reject`, body }),
      successMessage: () => 'Solicitud rechazada',
    },
    {
      key: 'cancel',
      label: 'Cancelar',
      icon: 'cancel',
      scope: 'row',
      permission: MANAGER,
      visible: (r) => ['open', 'approved'].includes(r.status),
      confirm: () => ({ title: '¿Cancelar la solicitud?', confirmLabel: 'Cancelar solicitud' }),
      request: (r) => ({ method: 'post', path: `/maintenance-requests/${r.id}/cancel` }),
      successMessage: () => 'Solicitud cancelada',
    },
  ],
};

// ---------------------------------------------------------------- Órdenes de trabajo

const workOrderSections: FormSection[] = [
  {
    title: 'Orden',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 200, full: true },
      { key: 'orderType', label: 'Tipo', type: 'select', options: optionsOf(WORK_ORDER_TYPES), default: 'corrective' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: 'medium' },
      { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 5000, full: true },
    ],
  },
  {
    title: 'Ubicación',
    fields: [
      { key: 'assetId', label: 'Equipo', type: 'relation', relation: ASSETS_SOURCE, hint: 'Si eliges un equipo, la categoría se toma de él' },
      { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
      { key: 'commonAreaId', label: 'Zona común', type: 'relation', relation: COMMON_AREAS_SOURCE },
      { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
      { key: 'locationDescription', label: 'Lugar exacto', type: 'text', maxLength: 255, full: true },
    ],
  },
  {
    title: 'Programación y presupuesto',
    fields: [
      { key: 'scheduledStartAt', label: 'Inicio programado', type: 'datetime' },
      { key: 'scheduledEndAt', label: 'Fin programado', type: 'datetime' },
      { key: 'estimatedCost', label: 'Costo estimado', type: 'decimal', min: 0, suffix: '$' },
      { key: 'budgetAmount', label: 'Presupuesto aprobado', type: 'decimal', min: 0, suffix: '$' },
      { key: 'assignedProviderId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE },
    ],
  },
];

export const WORK_ORDERS_RESOURCE: ResourceConfig = {
  endpoint: '/work-orders',
  permission: 'work_orders',
  // Editar la orden es de la administración; el técnico la opera con las acciones.
  permissions: { update: MANAGER },
  icon: 'assignment',
  basePath: `${BASE}/ordenes`,
  tabs: MAINTENANCE_TABS,
  labels: { singular: 'orden de trabajo', plural: 'Órdenes de trabajo', withArticle: 'la orden', create: 'Nueva orden' },
  searchPlaceholder: 'Buscar por número o título',
  emptyMessage: 'Trabajos correctivos y preventivos con su equipo, tareas, costos y verificación.',
  exportName: 'ordenes-trabajo',
  defaultSort: { field: 'createdAt', direction: 'desc' },
  columns: [
    { key: 'orderNumber', header: 'Orden', sortable: true, primary: true },
    { key: 'title', header: 'Título' },
    { key: 'orderType', header: 'Tipo', labels: WORK_ORDER_TYPES, hideOnMobile: true },
    { key: 'asset', header: 'Equipo', value: (r: any) => assetLabel(r.asset), hideOnMobile: true },
    { key: 'scheduledStartAt', header: 'Programada', type: 'datetime', sortable: true, hideOnMobile: true },
    { key: 'priority', header: 'Prioridad', type: 'status', sortable: true, hideOnMobile: true },
    { key: 'progress', header: 'Tareas', value: (r: any) => (r.progress?.tasksTotal ? `${r.progress.tasksDone}/${r.progress.tasksTotal}` : null), hideOnMobile: true },
    { key: 'isOverdue', header: 'Plazo', type: 'status', value: (r: any) => (r.isOverdue ? 'overdue' : null), hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', statusDomain: 'wo', sortable: true },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(WORK_ORDER_STATUSES) },
    { key: 'orderType', label: 'Tipo', type: 'select', options: optionsOf(WORK_ORDER_TYPES) },
    { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES) },
    { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
    { key: 'overdue', label: 'Plazo', type: 'boolean', options: [{ value: true, label: 'Atrasadas' }] },
    { key: 'mine', label: 'Asignación', type: 'boolean', options: [{ value: true, label: 'Asignadas a mí' }] },
    { key: 'from', label: 'Desde', type: 'date' },
    { key: 'to', label: 'Hasta', type: 'date' },
  ],
  form: [...workOrderSections, { title: 'Equipo de trabajo', description: 'Al asignar personal o proveedor la orden queda "Asignada".', fields: [assigneesField, tasksField('tasks', 'Tareas')] }],
  editForm: workOrderSections,
  editable: (r) => WO_OPEN.includes(r.status),
  deletable: (r) => r.status === 'draft',

  title: (r) => r.title,
  subtitle: (r) => [r.orderNumber, WORK_ORDER_TYPES[r.orderType], r.isOverdue ? 'Atrasada' : null].filter(Boolean).join(' · '),
  status: (r) => r.status,
  statusDomain: 'wo',
  detail: [
    {
      title: 'Orden',
      fields: [
        { key: 'description', header: 'Descripción' },
        { key: 'priority', header: 'Prioridad', labels: PRIORITIES },
        { key: 'asset', header: 'Equipo', value: (r: any) => assetLabel(r.asset), link: (r: any) => (r.asset ? [`${BASE}/equipos`, r.asset.id] : null) },
        { key: 'category.name', header: 'Categoría' },
        { key: 'place', header: 'Ubicación', value: placeOf },
        {
          key: 'maintenanceRequest.requestNumber',
          header: 'Solicitud de origen',
          link: (r: any) => (r.maintenanceRequest ? [`${BASE}/solicitudes`, r.maintenanceRequest.id] : null),
        },
        { key: 'maintenancePlanId', header: 'Plan preventivo', value: (r: any) => (r.maintenancePlanId ? 'Ver plan' : null), link: (r: any) => (r.maintenancePlanId ? [`${BASE}/planes`, r.maintenancePlanId] : null) },
      ],
    },
    {
      title: 'Ejecución',
      fields: [
        { key: 'assignedProvider.legalName', header: 'Proveedor' },
        { key: 'scheduledStartAt', header: 'Inicio programado', type: 'datetime' },
        { key: 'scheduledEndAt', header: 'Fin programado', type: 'datetime' },
        { key: 'startedAt', header: 'Iniciada', type: 'datetime' },
        { key: 'completedAt', header: 'Completada', type: 'datetime' },
        { key: 'verifiedAt', header: 'Verificada', type: 'datetime' },
        { key: 'completionNotes', header: 'Notas de cierre' },
        { key: 'satisfactionRating', header: 'Calificación', value: (r: any) => (r.satisfactionRating ? RATINGS[r.satisfactionRating] : null) },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Personal asignado',
      rows: (r) => r.workOrderAssignments,
      emptyMessage: 'Sin personal asignado.',
      columns: [
        { key: 'employee.person.fullName', header: 'Nombre', value: (a: any) => a.employee?.person?.fullName ?? a.employee?.employeeCode ?? null },
        { key: 'role', header: 'Rol', labels: ASSIGNEE_ROLES },
      ],
    },
  ],
  detailPanels: [WorkOrderTasksPanelComponent, { component: WorkOrderCostsPanelComponent, permission: MANAGER }],

  actions: [
    // Técnico (o administración)
    {
      key: 'start',
      label: 'Iniciar',
      icon: 'play_arrow',
      scope: 'row',
      tone: 'primary',
      inList: true,
      permission: TECH,
      visible: (r) => ['scheduled', 'assigned'].includes(r.status),
      confirm: () => ({ title: '¿Iniciar el trabajo?', message: 'Se registra la hora de inicio.', confirmLabel: 'Iniciar' }),
      request: (r) => ({ method: 'post', path: `/work-orders/${r.id}/start` }),
      successMessage: () => 'Orden en curso',
    },
    {
      key: 'resume',
      label: 'Reanudar',
      icon: 'play_arrow',
      scope: 'row',
      tone: 'primary',
      inList: true,
      permission: TECH,
      visible: (r) => r.status === 'on_hold',
      request: (r) => ({ method: 'post', path: `/work-orders/${r.id}/resume` }),
      successMessage: () => 'Orden en curso',
    },
    {
      key: 'complete',
      label: 'Completar',
      icon: 'task_alt',
      scope: 'row',
      tone: 'primary',
      permission: TECH,
      visible: (r) => r.status === 'in_progress',
      formTitle: 'Completar orden',
      submitLabel: 'Completar',
      form: (r) => [
        {
          title: 'Cierre',
          description:
            r.progress && r.progress.tasksDone < r.progress.tasksTotal
              ? `Faltan ${r.progress.tasksTotal - r.progress.tasksDone} tarea(s) por marcar.`
              : undefined,
          fields: [
            { key: 'completionNotes', label: 'Qué se hizo', type: 'textarea', maxLength: 5000, full: true },
            ...(r.progress && r.progress.tasksDone < r.progress.tasksTotal
              ? [{ key: 'acceptPendingTasks', label: 'Completar aunque falten tareas', type: 'boolean' as const, default: false, full: true, permission: MANAGER }]
              : []),
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/complete`, body }),
      successMessage: () => 'Orden completada. Queda pendiente de verificación.',
    },
    {
      key: 'pause',
      label: 'Pausar',
      icon: 'pause',
      scope: 'row',
      permission: TECH,
      visible: (r) => ['scheduled', 'assigned', 'in_progress'].includes(r.status),
      formTitle: 'Pausar orden',
      submitLabel: 'Pausar',
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true, placeholder: 'Ej. Esperando repuesto' }] }],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/pause`, body }),
      successMessage: () => 'Orden en pausa',
    },
    // Administración
    {
      key: 'assign',
      label: 'Asignar',
      icon: 'group_add',
      scope: 'row',
      permission: MANAGER,
      visible: (r) => WO_OPEN.includes(r.status),
      formTitle: 'Asignar orden',
      submitLabel: 'Guardar asignación',
      initial: (r) => ({
        assignees: (r.workOrderAssignments ?? []).map((a: any) => ({ employeeId: a.employeeId, role: a.role })),
        providerId: r.assignedProviderId ?? null,
      }),
      form: [{ title: 'Asignación', fields: [assigneesField, { key: 'providerId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE }] }],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/assign`, body }),
      successMessage: () => 'Asignación guardada. Se notificó al personal.',
    },
    {
      key: 'schedule',
      label: 'Programar',
      icon: 'event',
      scope: 'row',
      permission: MANAGER,
      visible: (r) => WO_OPEN.includes(r.status) && r.status !== 'in_progress',
      formTitle: 'Programar orden',
      submitLabel: 'Guardar',
      initial: (r) => ({ scheduledStartAt: r.scheduledStartAt, scheduledEndAt: r.scheduledEndAt }),
      form: [
        {
          title: 'Fechas',
          fields: [
            { key: 'scheduledStartAt', label: 'Inicio', type: 'datetime', required: true },
            { key: 'scheduledEndAt', label: 'Fin', type: 'datetime' },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/schedule`, body }),
      successMessage: () => 'Orden programada',
    },
    {
      key: 'verify',
      label: 'Verificar',
      icon: 'verified',
      scope: 'row',
      tone: 'primary',
      permission: 'work_orders.verify',
      visible: (r) => r.status === 'completed',
      formTitle: 'Verificar trabajo',
      submitLabel: 'Verificar',
      form: [
        {
          title: 'Verificación',
          description: 'Cierra la orden y la solicitud de origen. La calificación también se registra para el proveedor.',
          fields: [
            { key: 'satisfactionRating', label: 'Calificación', type: 'select', options: optionsOf(RATINGS) },
            { key: 'notes', label: 'Observaciones', type: 'textarea', maxLength: 2000, full: true },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/verify`, body: withRating(body) }),
      successMessage: () => 'Orden verificada',
    },
    {
      key: 'rework',
      label: 'Devolver para reproceso',
      icon: 'replay',
      scope: 'row',
      permission: MANAGER,
      visible: (r) => r.status === 'completed',
      formTitle: 'Devolver para reproceso',
      submitLabel: 'Devolver',
      form: [{ title: 'Motivo', fields: [{ key: 'reason', label: '¿Qué falta?', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/rework`, body }),
      successMessage: () => 'Orden devuelta a "En curso"',
    },
    {
      key: 'expense',
      label: 'Generar gasto',
      icon: 'receipt_long',
      scope: 'row',
      permission: 'expenses.create',
      visible: (r) => ['completed', 'verified'].includes(r.status) && !r.expenseId && Number(r.finalCost ?? 0) > 0,
      confirm: () => ({ title: '¿Generar el gasto?', message: 'Se crea un gasto en borrador en Finanzas con el costo final de la orden.', confirmLabel: 'Generar' }),
      request: (r) => ({ method: 'post', path: `/work-orders/${r.id}/expense` }),
      successMessage: (res) => `Gasto ${res?.expense?.expenseNumber ?? ''} creado en borrador`,
    },
    {
      key: 'cancel',
      label: 'Cancelar orden',
      icon: 'cancel',
      scope: 'row',
      tone: 'danger',
      permission: MANAGER,
      visible: (r) => WO_OPEN.includes(r.status),
      formTitle: 'Cancelar orden',
      submitLabel: 'Cancelar orden',
      form: (r) => [
        {
          title: 'Motivo',
          fields: [
            { key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true },
            ...(r.maintenancePlanId
              ? [{ key: 'advancePlan', label: 'Saltar este ciclo del plan preventivo (no volver a generar la orden)', type: 'boolean' as const, default: false, full: true }]
              : []),
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: `/work-orders/${r.id}/cancel`, body }),
      successMessage: () => 'Orden cancelada',
    },
  ],
};

// ---------------------------------------------------------------- Equipos

export const ASSETS_RESOURCE: ResourceConfig = {
  endpoint: '/assets',
  permission: 'assets',
  icon: 'precision_manufacturing',
  basePath: `${BASE}/equipos`,
  tabs: MAINTENANCE_TABS,
  labels: { singular: 'equipo', plural: 'Equipos y activos', withArticle: 'el equipo', create: 'Nuevo equipo' },
  searchPlaceholder: 'Buscar por código, nombre, serie o marca',
  emptyMessage: 'Ascensores, bombas, plantas, cámaras… con su hoja de vida, garantía y mantenimientos.',
  exportName: 'equipos',
  defaultSort: { field: 'code', direction: 'asc' },
  columns: [
    { key: 'code', header: 'Código', sortable: true, primary: true },
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'category.name', header: 'Categoría', hideOnMobile: true },
    { key: 'place', header: 'Ubicación', value: placeOf, hideOnMobile: true },
    { key: 'nextMaintenanceDate', header: 'Próximo mantenimiento', type: 'date', sortable: true, hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', sortable: true },
  ],
  filters: [
    { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ASSET_STATUSES) },
    { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
    { key: 'buildingId', label: 'Torre', type: 'relation', relation: BUILDINGS_SOURCE },
    { key: 'commonAreaId', label: 'Zona común', type: 'relation', relation: COMMON_AREAS_SOURCE },
  ],
  form: [
    {
      title: 'Identificación',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 40, placeholder: 'Ej. ASC-01', hint: 'Se guarda en mayúsculas' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 150, placeholder: 'Ej. Ascensor torre 1' },
        { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
        { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ASSET_STATUSES), default: 'operational' },
        { key: 'brand', label: 'Marca', type: 'text', maxLength: 80 },
        { key: 'model', label: 'Modelo', type: 'text', maxLength: 80 },
        { key: 'serialNumber', label: 'Número de serie', type: 'text', maxLength: 80 },
      ],
    },
    {
      title: 'Ubicación',
      fields: [
        { key: 'buildingId', label: 'Torre o bloque', type: 'relation', relation: BUILDINGS_SOURCE },
        { key: 'commonAreaId', label: 'Zona común', type: 'relation', relation: COMMON_AREAS_SOURCE },
        { key: 'locationDescription', label: 'Lugar exacto', type: 'text', maxLength: 255, full: true, placeholder: 'Ej. Cuarto de máquinas, sótano 1' },
      ],
    },
    {
      title: 'Compra y garantía',
      fields: [
        { key: 'providerId', label: 'Proveedor / mantenedor', type: 'relation', relation: PROVIDERS_SOURCE },
        { key: 'purchaseDate', label: 'Fecha de compra', type: 'date' },
        { key: 'installationDate', label: 'Fecha de instalación', type: 'date' },
        { key: 'purchaseValue', label: 'Valor de compra', type: 'decimal', min: 0, suffix: '$' },
        { key: 'warrantyUntil', label: 'Garantía hasta', type: 'date' },
        { key: 'usefulLifeYears', label: 'Vida útil', help: 'Cuántos años se espera que dure el equipo. Sirve para planear su reemplazo.', type: 'number', min: 1, max: 100, suffix: 'años' },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 4000, full: true },
      ],
    },
  ],

  title: (r) => r.name,
  subtitle: (r) => [r.code, r.category?.name, [r.brand, r.model].filter(Boolean).join(' ')].filter(Boolean).join(' · '),
  status: (r) => r.status,
  detail: [
    {
      title: 'Equipo',
      fields: [
        { key: 'serialNumber', header: 'Número de serie' },
        { key: 'place', header: 'Ubicación', value: placeOf },
        { key: 'locationDescription', header: 'Lugar exacto' },
        { key: 'provider.legalName', header: 'Proveedor / mantenedor' },
        { key: 'qrCode', header: 'Código QR' },
        { key: 'notes', header: 'Notas' },
      ],
    },
    {
      title: 'Mantenimiento y garantía',
      fields: [
        { key: 'lastMaintenanceDate', header: 'Último mantenimiento', type: 'date' },
        { key: 'nextMaintenanceDate', header: 'Próximo mantenimiento', type: 'date' },
        { key: 'installationDate', header: 'Instalado', type: 'date' },
        { key: 'purchaseValue', header: 'Valor de compra', type: 'money' },
        { key: 'warrantyUntil', header: 'Garantía hasta', type: 'date' },
        { key: 'usefulLifeYears', header: 'Vida útil', type: 'number', suffix: ' años' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Planes preventivos',
      rows: (r) => r.maintenancePlans,
      emptyMessage: 'Sin planes preventivos.',
      columns: [
        { key: 'title', header: 'Plan', link: (p: any) => [`${BASE}/planes`, p.id] },
        { key: 'interval', header: 'Frecuencia', value: (p: any) => everyLabel(p) },
        { key: 'nextDueDate', header: 'Próxima', type: 'date' },
        { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
      ],
    },
  ],
  detailPanels: [{ component: AssetHistoryPanelComponent, permission: 'assets.view' }],
  actions: [
    {
      key: 'work-order',
      label: 'Crear orden de trabajo',
      icon: 'assignment_add',
      scope: 'row',
      permission: 'work_orders.create',
      visible: (r) => r.status !== 'decommissioned',
      formTitle: 'Orden de trabajo para el equipo',
      submitLabel: 'Crear orden',
      form: (r) => [
        {
          title: 'Orden',
          fields: [
            { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 200, full: true, default: `Revisión ${r.name}`.slice(0, 200) },
            { key: 'orderType', label: 'Tipo', type: 'select', options: optionsOf(WORK_ORDER_TYPES), default: 'corrective' },
            { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: 'medium' },
            { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 5000, full: true },
          ],
        },
      ],
      request: (r, body) => ({ method: 'post', path: '/work-orders', body: { ...body, assetId: r.id } }),
      successMessage: (res) => `Orden ${res?.orderNumber ?? ''} creada`,
    },
  ],
};

// ---------------------------------------------------------------- Planes preventivos

/** "Cada 3 meses" */
export function everyLabel(p: { intervalValue?: number | null; intervalUnit?: string | null }): string | null {
  if (!p.intervalValue) return null;
  const unit = (INTERVAL_UNITS[p.intervalUnit ?? 'month'] ?? '').toLowerCase();
  const singular: Record<string, string> = { días: 'día', semanas: 'semana', meses: 'mes', años: 'año' };
  return `Cada ${p.intervalValue === 1 ? '' : `${p.intervalValue} `}${p.intervalValue === 1 ? singular[unit] ?? unit : unit}`;
}

export const MAINTENANCE_PLANS_RESOURCE: ResourceConfig = {
  endpoint: '/maintenance-plans',
  permission: 'maintenance',
  icon: 'event_repeat',
  basePath: `${BASE}/planes`,
  tabs: MAINTENANCE_TABS,
  labels: { singular: 'plan', plural: 'Planes preventivos', withArticle: 'el plan', create: 'Nuevo plan' },
  searchPlaceholder: 'Buscar por título',
  emptyMessage: 'Mantenimientos periódicos: el sistema genera la orden de trabajo cuando se acerca la fecha.',
  exportName: 'planes-preventivos',
  defaultSort: { field: 'nextDueDate', direction: 'asc' },
  columns: [
    { key: 'title', header: 'Plan', sortable: true, primary: true },
    { key: 'asset', header: 'Equipo', value: (r: any) => assetLabel(r.asset) ?? r.category?.name ?? null, hideOnMobile: true },
    { key: 'interval', header: 'Frecuencia', value: everyLabel, hideOnMobile: true },
    { key: 'nextDueDate', header: 'Próxima', type: 'date', sortable: true },
    { key: 'priority', header: 'Prioridad', type: 'status', hideOnMobile: true },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [
    { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE },
    { key: 'isActive', label: 'Estado', type: 'boolean', options: [{ value: true, label: 'Activos' }, { value: false, label: 'Inactivos' }], default: true },
  ],
  form: [
    {
      title: 'Plan',
      fields: [
        { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 200, full: true, placeholder: 'Ej. Mantenimiento mensual del ascensor' },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 4000, full: true },
        { key: 'assetId', label: 'Equipo', type: 'relation', relation: ASSETS_SOURCE, requiredWhen: (v) => !v['categoryId'], hint: 'Equipo o categoría: al menos uno' },
        { key: 'categoryId', label: 'Categoría', type: 'relation', relation: MAINTENANCE_CATEGORIES_SOURCE, requiredWhen: (v) => !v['assetId'] },
        { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(PRIORITIES), default: 'medium' },
        { key: 'isActive', label: 'Activo', type: 'boolean', default: true },
      ],
    },
    {
      title: 'Frecuencia',
      fields: [
        { key: 'intervalValue', label: 'Cada', help: 'Cada cuánto se repite el mantenimiento, junto con la unidad. Por ejemplo: cada 3 meses.', type: 'number', required: true, min: 1, max: 1000, default: 1 },
        { key: 'intervalUnit', label: 'Unidad', type: 'select', options: optionsOf(INTERVAL_UNITS), default: 'month' },
        { key: 'startDate', label: 'Desde', type: 'date', hint: 'Vacío: hoy' },
        { key: 'lastDoneDate', label: 'Última vez que se hizo', type: 'date' },
        { key: 'nextDueDate', label: 'Próxima fecha', type: 'date', hint: 'Vacío: se calcula con la última vez o el inicio' },
        { key: 'advanceNoticeDays', label: 'Generar la orden con', help: 'Cuántos días antes de la fecha programada se crea la orden de trabajo, para alcanzar a coordinar con el proveedor.', type: 'number', min: 0, max: 365, default: 7, suffix: 'días de anticipación' },
      ],
    },
    {
      title: 'Ejecución',
      fields: [
        { key: 'assignedEmployeeId', label: 'Empleado responsable', type: 'relation', relation: EMPLOYEES_SOURCE },
        { key: 'assignedProviderId', label: 'Proveedor', type: 'relation', relation: PROVIDERS_SOURCE },
        { key: 'estimatedCost', label: 'Costo estimado', type: 'decimal', min: 0, suffix: '$' },
        { key: 'estimatedDurationMinutes', label: 'Duración estimada', type: 'number', min: 1, max: 100000, suffix: 'min' },
        tasksField('checklist', 'Lista de chequeo'),
      ],
    },
  ],
  toForm: (r) => ({ ...r, checklist: checklistRows(r.checklist) }),

  title: (r) => r.title,
  subtitle: (r) => [everyLabel(r), assetLabel(r.asset) ?? r.category?.name].filter(Boolean).join(' · '),
  status: activeStatus,
  detail: [
    {
      title: 'Plan',
      fields: [
        { key: 'description', header: 'Descripción' },
        { key: 'asset', header: 'Equipo', value: (r: any) => assetLabel(r.asset), link: (r: any) => (r.asset ? [`${BASE}/equipos`, r.asset.id] : null) },
        { key: 'category.name', header: 'Categoría' },
        { key: 'priority', header: 'Prioridad', labels: PRIORITIES },
        { key: 'assignedProvider.legalName', header: 'Proveedor' },
        { key: 'assignedEmployee.employeeCode', header: 'Empleado responsable' },
      ],
    },
    {
      title: 'Frecuencia',
      fields: [
        { key: 'interval', header: 'Frecuencia', value: everyLabel },
        { key: 'lastDoneDate', header: 'Última vez', type: 'date' },
        { key: 'nextDueDate', header: 'Próxima', type: 'date' },
        { key: 'advanceNoticeDays', header: 'Anticipación', type: 'number', suffix: ' días' },
        { key: 'estimatedCost', header: 'Costo estimado', type: 'money' },
        { key: 'estimatedDurationMinutes', header: 'Duración estimada', type: 'number', suffix: ' min' },
      ],
    },
  ],
  detailTables: [
    {
      title: 'Lista de chequeo',
      rows: (r) => checklistRows(r.checklist),
      emptyMessage: 'Sin tareas definidas.',
      columns: [{ key: 'description', header: 'Tarea' }],
    },
  ],
  actions: [
    {
      key: 'generate',
      label: 'Generar orden ahora',
      icon: 'assignment_add',
      scope: 'row',
      tone: 'primary',
      permission: 'work_orders.create',
      visible: (r) => r.isActive !== false,
      confirm: (r) => ({
        title: '¿Generar la orden de trabajo?',
        message: `Se crea la orden preventiva programada para el ${r.nextDueDate ?? 'próximo vencimiento'}, con su lista de chequeo.`,
        confirmLabel: 'Generar',
      }),
      request: (r) => ({ method: 'post', path: `/maintenance-plans/${r.id}/generate` }),
      successMessage: (res) => `Orden ${res?.orderNumber ?? ''} generada`,
    },
  ],
};

// ---------------------------------------------------------------- Categorías

export const MAINTENANCE_CATEGORIES_RESOURCE: ResourceConfig = {
  endpoint: '/maintenance-categories',
  permission: 'maintenance',
  icon: 'category',
  basePath: `${BASE}/categorias`,
  tabs: MAINTENANCE_TABS,
  labels: { singular: 'categoría', plural: 'Categorías de mantenimiento', withArticle: 'la categoría', create: 'Nueva categoría' },
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Agrupan equipos, solicitudes y órdenes (eléctrico, hidráulico, ascensores…) para los indicadores de costo.',
  exportName: 'categorias-mantenimiento',
  defaultSort: { field: 'name', direction: 'asc' },
  columns: [
    { key: 'code', header: 'Código', sortable: true, primary: true },
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'description', header: 'Descripción', hideOnMobile: true },
    { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [{ key: 'isActive', label: 'Estado', type: 'boolean', options: [{ value: true, label: 'Activas' }, { value: false, label: 'Inactivas' }] }],
  form: [
    {
      title: 'Categoría',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. ELEC', hint: 'Se guarda en mayúsculas' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, minLength: 2, maxLength: 120, placeholder: 'Ej. Eléctrico' },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 2000, full: true },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
      ],
    },
  ],
  title: (r) => r.name,
  subtitle: (r) => r.code,
  status: activeStatus,
  detail: [{ title: 'Categoría', fields: [{ key: 'description', header: 'Descripción' }] }],
};
