/**
 * Etiquetas en español de los ENUM del backend (models/generated). Se usan en columnas (labels),
 * selects (optionsOf) y detalles. Si el backend agrega un valor, aquí se agrega su texto.
 */

export const DOCUMENT_TYPES: Record<string, string> = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  NIT: 'NIT',
  PA: 'Pasaporte',
  TI: 'Tarjeta de identidad',
  RC: 'Registro civil',
  PEP: 'Permiso especial de permanencia',
  PPT: 'Permiso por protección temporal',
  NUIP: 'NUIP',
  OTHER: 'Otro',
};

export const PERSON_KINDS: Record<string, string> = {
  natural: 'Persona natural',
  legal: 'Persona jurídica',
};

export const UNIT_KINDS: Record<string, string> = {
  apartment: 'Apartamento',
  house: 'Casa',
  commercial_space: 'Local comercial',
  office: 'Oficina',
  penthouse: 'Penthouse',
  studio: 'Apartaestudio',
  other: 'Otro',
};

export const OCCUPANCY_STATUSES: Record<string, string> = {
  owner_occupied: 'Habitado por propietario',
  rented: 'Arrendado',
  vacant: 'Desocupado',
  for_sale: 'En venta',
  for_rent: 'En arriendo',
  under_renovation: 'En remodelación',
  unavailable: 'No disponible',
};

export const BUILDING_TYPES: Record<string, string> = {
  tower: 'Torre',
  block: 'Bloque',
  building: 'Edificio',
  sector: 'Sector',
  house_cluster: 'Manzana de casas',
  commercial_center: 'Centro comercial',
  parking_building: 'Edificio de parqueaderos',
  other: 'Otro',
};

export const RESIDENT_TYPES: Record<string, string> = {
  owner: 'Propietario',
  tenant: 'Arrendatario',
  family_member: 'Familiar',
  authorized_occupant: 'Ocupante autorizado',
  domestic_worker: 'Empleado doméstico',
  other: 'Otro',
};

/** Activo/inactivo como estado traducido (para columnas type 'status'). */
export const activeStatus = (row: { isActive?: boolean | null }) => (row.isActive === false ? 'inactive' : 'active');

// ---------- Finanzas ----------

export const INVOICE_TYPES: Record<string, string> = {
  administration: 'Administración',
  extraordinary: 'Cuota extraordinaria',
  service: 'Servicio',
  fine: 'Multa',
  interest: 'Intereses de mora',
  agreement: 'Acuerdo de pago',
  credit_note: 'Nota crédito',
  other: 'Otro',
};

export const INVOICE_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  issued: 'Emitida',
  partially_paid: 'Abonada',
  paid: 'Pagada',
  overdue: 'Vencida',
  void: 'Anulada',
  written_off: 'Castigada',
  in_agreement: 'En acuerdo de pago',
};

export const PAYMENT_METHODS: Record<string, string> = {
  bank_transfer: 'Transferencia',
  bank_deposit: 'Consignación',
  cash: 'Efectivo',
  pse: 'PSE',
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  debit_card: 'Tarjeta débito',
  credit_card: 'Tarjeta crédito',
  check: 'Cheque',
  online_gateway: 'Pasarela en línea',
  credit_balance: 'Saldo a favor',
  other: 'Otro',
};

export const PAYMENT_STATUSES: Record<string, string> = {
  pending: 'Por confirmar',
  confirmed: 'Confirmado',
  rejected: 'Rechazado',
  reversed: 'Reversado',
};

export const FEE_CONCEPT_TYPES: Record<string, string> = {
  ordinary_admin: 'Administración ordinaria',
  extraordinary: 'Cuota extraordinaria',
  parking: 'Parqueadero',
  common_area: 'Zona común',
  reservation: 'Reserva',
  fine: 'Multa',
  late_interest: 'Interés de mora',
  payment_agreement: 'Acuerdo de pago',
  utilities: 'Servicios públicos',
  damage: 'Daños',
  moving_fee: 'Trasteo',
  discount: 'Descuento',
  adjustment: 'Ajuste',
  other: 'Otro',
};

export const CALCULATION_METHODS: Record<string, string> = {
  fixed: 'Valor fijo',
  by_coefficient: 'Por coeficiente de copropiedad',
  by_area: 'Por área privada (m²)',
  by_unit_kind: 'Por tipo de inmueble',
  manual: 'Manual',
};

export const MONTHS: Record<string, string> = {
  1: 'Enero', 2: 'Febrero', 3: 'Marzo', 4: 'Abril', 5: 'Mayo', 6: 'Junio',
  7: 'Julio', 8: 'Agosto', 9: 'Septiembre', 10: 'Octubre', 11: 'Noviembre', 12: 'Diciembre',
};

// ---------- Portería ----------

export const VISIT_TYPES: Record<string, string> = {
  guest: 'Invitado',
  delivery: 'Domicilio / entrega',
  service_provider: 'Prestador de servicio',
  moving: 'Trasteo',
  contractor: 'Contratista',
  external_worker: 'Trabajador externo',
  taxi_rideshare: 'Taxi / transporte',
  official: 'Entidad oficial',
  other: 'Otro',
};

export const VISIT_STATUSES: Record<string, string> = {
  preauthorized: 'Preautorizada',
  expected: 'Esperada',
  checked_in: 'Dentro',
  checked_out: 'Salió',
  denied: 'Rechazada',
  expired: 'Vencida',
  cancelled: 'Cancelada',
  no_show: 'No asistió',
};

/** Cómo autorizó el residente un ingreso que registra la portería. */
export const WALK_IN_AUTHORIZATION: Record<string, string> = {
  preauthorized: 'Preautorizada (sin llamada)',
  intercom: 'Citófono',
  phone_call: 'Llamada telefónica',
  in_person: 'En persona',
  manual: 'Otro (manual)',
};

export const AUTHORIZATION_METHODS: Record<string, string> = {
  ...WALK_IN_AUTHORIZATION,
  app: 'App del residente',
  qr: 'Código QR',
};

export const VEHICLE_TYPES: Record<string, string> = {
  car: 'Carro',
  motorcycle: 'Moto',
  bicycle: 'Bicicleta',
  truck: 'Camión',
  van: 'Camioneta / van',
  electric_scooter: 'Patineta eléctrica',
  other: 'Otro',
};

export const ACCESS_POINT_TYPES: Record<string, string> = {
  main_gate: 'Portería principal',
  pedestrian: 'Peatonal',
  vehicular: 'Vehicular',
  service: 'Servicio',
  tower_lobby: 'Lobby de torre',
  garage: 'Parqueadero',
  other: 'Otro',
};

export const ACCESS_DIRECTIONS: Record<string, string> = { in: 'Entrada', out: 'Salida' };

export const ACCESS_METHODS: Record<string, string> = {
  qr: 'QR',
  rfid: 'Tarjeta / tag',
  biometric: 'Biométrico',
  facial: 'Reconocimiento facial',
  plate_recognition: 'Lectura de placa',
  manual: 'Manual',
  remote: 'Remoto',
  pin: 'PIN',
};

export const ACCESS_SUBJECTS: Record<string, string> = {
  resident: 'Residente',
  visitor: 'Visitante',
  employee: 'Empleado',
  provider: 'Proveedor',
  vehicle: 'Vehículo',
  other: 'Otro',
};

export const ALERT_TYPES: Record<string, string> = {
  unauthorized_visitor: 'Visitante no autorizado',
  blacklisted_visitor: 'Visitante vetado',
  expired_authorization: 'Autorización vencida',
  unregistered_vehicle: 'Vehículo no registrado',
  forced_entry: 'Ingreso forzado',
  panic_button: 'Botón de pánico',
  tailgating: 'Ingreso en cola (sin registro)',
  other: 'Otro',
};

export const ALERT_SEVERITIES: Record<string, string> = {
  info: 'Informativa',
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
};

// ---------- PQRS ----------

export const PQRS_TYPES: Record<string, string> = {
  petition: 'Petición',
  complaint: 'Queja',
  claim: 'Reclamo',
  suggestion: 'Sugerencia',
  damage_report: 'Reporte de daño',
  coexistence_report: 'Convivencia',
  administrative_request: 'Solicitud administrativa',
  document_request: 'Solicitud de documento',
  compliment: 'Felicitación',
  other: 'Otro',
};

export const PQRS_STATUSES: Record<string, string> = {
  new: 'Nueva',
  in_review: 'En revisión',
  in_progress: 'En curso',
  waiting_requester: 'Esperando respuesta',
  escalated: 'Escalada',
  resolved: 'Resuelta',
  closed: 'Cerrada',
  rejected: 'Rechazada',
  reopened: 'Reabierta',
};

/** Estados a los que puede pasar un ticket desde cada estado (igual que TRANSITIONS en pqrs.service.js). */
export const PQRS_TRANSITIONS: Record<string, string[]> = {
  new: ['in_review', 'in_progress', 'resolved', 'rejected', 'escalated'],
  in_review: ['in_progress', 'waiting_requester', 'resolved', 'rejected', 'escalated'],
  in_progress: ['waiting_requester', 'resolved', 'rejected', 'escalated'],
  waiting_requester: ['in_progress', 'resolved', 'closed'],
  escalated: ['in_progress', 'resolved', 'rejected'],
  resolved: ['closed', 'reopened'],
  closed: ['reopened'],
  rejected: ['reopened'],
  reopened: ['in_review', 'in_progress', 'resolved', 'rejected', 'escalated'],
};

export const PRIORITIES: Record<string, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  urgent: 'Urgente',
  emergency: 'Emergencia',
};

export const CONTACT_CHANNELS: Record<string, string> = {
  app: 'App',
  web: 'Web',
  email: 'Correo',
  phone: 'Teléfono',
  in_person: 'En persona',
  whatsapp: 'WhatsApp',
  other: 'Otro',
};

export const RATINGS: Record<string, string> = {
  5: '★★★★★ Excelente',
  4: '★★★★ Buena',
  3: '★★★ Regular',
  2: '★★ Mala',
  1: '★ Muy mala',
};

// ---------- Zonas comunes ----------

export const AREA_TYPES: Record<string, string> = {
  pool: 'Piscina',
  social_hall: 'Salón social',
  event_hall: 'Salón de eventos',
  gym: 'Gimnasio',
  sports_court: 'Cancha',
  bbq: 'Zona BBQ',
  terrace: 'Terraza',
  visitor_parking: 'Parqueadero de visitantes',
  playground: 'Parque infantil',
  coworking: 'Coworking',
  sauna_spa: 'Sauna / spa',
  laundry: 'Lavandería',
  pet_area: 'Zona de mascotas',
  other: 'Otra',
};

export const AREA_STATUSES: Record<string, string> = {
  available: 'Disponible',
  maintenance: 'En mantenimiento',
  closed: 'Cerrada',
  inactive: 'Inactiva',
};

export const RESERVATION_STATUSES: Record<string, string> = {
  pending: 'Por aprobar',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
  in_use: 'En uso',
  completed: 'Finalizada',
  no_show: 'No asistió',
};

export const DEPOSIT_STATUSES: Record<string, string> = {
  not_required: 'Sin depósito',
  pending: 'Pendiente',
  paid: 'Pagado',
  refunded: 'Devuelto',
  partially_refunded: 'Devuelto parcial',
  retained: 'Retenido',
};

export const DAMAGE_STATUSES: Record<string, string> = {
  reported: 'Reportado',
  assessed: 'Evaluado',
  charged: 'Cobrado',
  waived: 'Condonado',
  resolved: 'Resuelto',
};

/** Días ISO (1 = lunes … 7 = domingo), como day_of_week en common_area_schedules. */
export const WEEKDAYS: Record<string, string> = {
  1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo',
};

// Comunicaciones (announcements, notifications, notification_templates)
export const ANNOUNCEMENT_TYPES: Record<string, string> = {
  general: 'General',
  emergency: 'Emergencia',
  maintenance: 'Mantenimiento',
  payment_reminder: 'Recordatorio de pago',
  meeting: 'Reunión o asamblea',
  event: 'Evento',
  regulation: 'Reglamento',
  security: 'Seguridad',
  other: 'Otro',
};

export const ANNOUNCEMENT_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  scheduled: 'Programado',
  published: 'Publicado',
  archived: 'Archivado',
};

/** Audiencias que el front puede armar. Piso y rol existen en el backend, pero aún no hay endpoints para listarlos. */
export const AUDIENCE_TYPES: Record<string, string> = {
  all: 'Todo el conjunto',
  building: 'Torres o bloques',
  floor: 'Pisos',
  unit: 'Inmuebles',
  role: 'Usuarios con un rol',
  custom: 'Personas específicas',
};

/** Todas las audiencias del backend (para mostrar las ya guardadas). */
export const AUDIENCE_LABELS: Record<string, string> = {
  ...AUDIENCE_TYPES,
};

export const NOTIFICATION_CHANNELS: Record<string, string> = {
  in_app: 'En la app',
  email: 'Correo',
  whatsapp: 'WhatsApp',
  push: 'Push',
  sms: 'SMS',
};

export const NOTIFICATION_TYPES: Record<string, string> = {
  announcement: 'Comunicados',
  emergency: 'Emergencias',
  maintenance: 'Mantenimiento',
  payment_reminder: 'Pagos',
  reservation: 'Reservas',
  visitor: 'Visitantes',
  package: 'Paquetes',
  pqrs: 'PQRS',
  expiration: 'Vencimientos',
  assembly: 'Asambleas',
  system: 'Sistema',
  other: 'Otras',
};

// Mantenimiento (maintenance_requests, work_orders, assets, maintenance_plans)
export const MAINTENANCE_REQUEST_STATUSES: Record<string, string> = {
  open: 'Abierta',
  approved: 'Aprobada',
  converted: 'En orden de trabajo',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
  closed: 'Cerrada',
};

export const WORK_ORDER_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  scheduled: 'Programada',
  assigned: 'Asignada',
  in_progress: 'En curso',
  on_hold: 'En pausa',
  completed: 'Completada',
  verified: 'Verificada',
  cancelled: 'Cancelada',
};

export const WORK_ORDER_TYPES: Record<string, string> = {
  corrective: 'Correctiva',
  preventive: 'Preventiva',
  predictive: 'Predictiva',
  improvement: 'Mejora',
  inspection: 'Inspección',
  emergency: 'Emergencia',
};

export const WORK_ORDER_COST_TYPES: Record<string, string> = {
  labor: 'Mano de obra',
  material: 'Materiales',
  service: 'Servicio',
  transport: 'Transporte',
  other: 'Otro',
};

export const ASSIGNEE_ROLES: Record<string, string> = {
  lead: 'Responsable',
  assistant: 'Apoyo',
};

export const ASSET_STATUSES: Record<string, string> = {
  operational: 'Operativo',
  under_maintenance: 'En mantenimiento',
  out_of_service: 'Fuera de servicio',
  decommissioned: 'Dado de baja',
};

export const INTERVAL_UNITS: Record<string, string> = {
  day: 'Días',
  week: 'Semanas',
  month: 'Meses',
  year: 'Años',
};

// Asambleas (assemblies, votings, assembly_decisions, governing_body_members)
/** Solo asambleas de propietarios (el backend aún no maneja reuniones de consejo o comité). */
export const ASSEMBLY_TYPES: Record<string, string> = {
  ordinary: 'Ordinaria',
  extraordinary: 'Extraordinaria',
  non_face_to_face: 'No presencial',
  second_call: 'Segunda convocatoria',
};

export const ASSEMBLY_MODALITIES: Record<string, string> = {
  in_person: 'Presencial',
  virtual: 'Virtual',
  hybrid: 'Mixta',
};

export const ASSEMBLY_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  convened: 'Convocada',
  in_progress: 'En curso',
  completed: 'Realizada',
  postponed: 'Aplazada',
  cancelled: 'Cancelada',
};

export const ATTENDANCE_TYPES: Record<string, string> = {
  owner: 'Propietario',
  proxy: 'Apoderado',
  legal_representative: 'Representante legal',
};

export const VOTING_TYPES: Record<string, string> = {
  simple_majority: 'Mayoría simple (más del 50 % de los presentes)',
  coefficient_majority: 'Mayoría absoluta (más del 50 % del total)',
  qualified_70: 'Mayoría calificada (70 % del total)',
  unanimity: 'Unanimidad',
  election: 'Elección (gana la opción con más votos)',
  informative: 'Consulta informativa (sin resultado)',
};

export const VOTE_BASES: Record<string, string> = {
  coefficient: 'Por coeficiente',
  unit: 'Un voto por inmueble',
  person: 'Un voto por persona',
};

export const VOTING_RESULTS: Record<string, string> = {
  pending: 'Sin resultado',
  approved: 'Aprobada',
  rejected: 'No aprobada',
  tie: 'Empate',
  no_quorum: 'Sin quórum',
};

export const OPTION_KINDS: Record<string, string> = {
  choice: 'Opción',
  abstention: 'Abstención',
  blank: 'Voto en blanco',
};

export const DECISION_STATUSES: Record<string, string> = {
  pending: 'Pendiente',
  in_progress: 'En ejecución',
  completed: 'Cumplida',
  cancelled: 'Cancelada',
  overdue: 'Vencida',
};

/** Transiciones permitidas de una decisión (backend: decisions.service T). */
export const DECISION_TRANSITIONS: Record<string, string[]> = {
  pending: ['in_progress', 'completed', 'cancelled'],
  in_progress: ['completed', 'cancelled', 'pending'],
  overdue: ['in_progress', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const GOVERNING_POSITIONS: Record<string, string> = {
  administrator: 'Administrador',
  council_president: 'Presidente del consejo',
  council_vice_president: 'Vicepresidente del consejo',
  council_secretary: 'Secretario del consejo',
  council_member: 'Consejero',
  alternate_member: 'Consejero suplente',
  fiscal_auditor: 'Revisor fiscal',
  coexistence_committee_member: 'Comité de convivencia',
  assembly_president: 'Presidente de asamblea',
  other: 'Otro',
};

// ---------- Recursos humanos ----------

export const EMPLOYMENT_ORIGINS: Record<string, string> = {
  direct: 'Contratación directa',
  outsourced: 'Tercerizado (empresa contratista)',
};

export const EMPLOYMENT_STATUSES: Record<string, string> = {
  active: 'Activo',
  on_vacation: 'En vacaciones',
  on_leave: 'En licencia',
  suspended: 'Suspendido',
  terminated: 'Retirado',
};

export const JOB_CATEGORIES: Record<string, string> = {
  security: 'Vigilancia',
  cleaning: 'Aseo',
  gardening: 'Jardinería',
  technical: 'Técnico',
  administrative: 'Administrativo',
  maintenance: 'Mantenimiento',
  concierge: 'Conserjería',
  pool: 'Piscina',
  other: 'Otro',
};

export const CONTRACT_TYPES: Record<string, string> = {
  indefinite: 'Término indefinido',
  fixed_term: 'Término fijo',
  work_or_labor: 'Obra o labor',
  service_provision: 'Prestación de servicios',
  apprenticeship: 'Aprendizaje',
  daily_wage: 'Jornal',
};

export const SALARY_TYPES: Record<string, string> = {
  ordinary: 'Ordinario',
  integral: 'Integral',
};

export const CONTRACT_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  active: 'Vigente',
  expired: 'Vencido',
  terminated: 'Terminado',
  renewed: 'Renovado',
  cancelled: 'Anulado',
};

export const SHIFT_STATUSES: Record<string, string> = {
  scheduled: 'Programado',
  worked: 'Trabajado',
  absent: 'Ausente',
  swapped: 'Cambiado',
  cancelled: 'Cancelado',
};

export const ATTENDANCE_STATUSES: Record<string, string> = {
  present: 'Presente',
  late: 'Llegó tarde',
  absent: 'Ausente',
  justified_absence: 'Ausencia justificada',
  rest_day: 'Descanso',
  holiday: 'Festivo',
};

export const CHECK_SOURCES: Record<string, string> = {
  manual: 'Manual',
  biometric: 'Biométrico',
  app: 'App',
  rfid: 'Tarjeta',
  gatehouse: 'Portería',
};

export const LEAVE_TYPES: Record<string, string> = {
  vacation: 'Vacaciones',
  sick_leave: 'Incapacidad',
  maternity: 'Licencia de maternidad',
  paternity: 'Licencia de paternidad',
  bereavement: 'Licencia de luto',
  unpaid_leave: 'Licencia no remunerada',
  paid_permission: 'Permiso remunerado',
  work_accident: 'Accidente de trabajo',
  other: 'Otro',
};

export const REQUEST_STATUSES: Record<string, string> = {
  pending: 'Pendiente',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
};

export const OVERTIME_TYPES: Record<string, string> = {
  day_overtime: 'Extra diurna',
  night_overtime: 'Extra nocturna',
  sunday_holiday_day: 'Dominical o festivo diurno',
  sunday_holiday_night: 'Dominical o festivo nocturno',
  sunday_holiday_overtime_day: 'Extra dominical o festiva diurna',
  sunday_holiday_overtime_night: 'Extra dominical o festiva nocturna',
  night_surcharge: 'Recargo nocturno',
};

export const NOVELTY_TYPES: Record<string, string> = {
  late_arrival: 'Llegada tarde',
  absence: 'Ausencia',
  permission: 'Permiso',
  memorandum: 'Memorando',
  disciplinary: 'Proceso disciplinario',
  commendation: 'Felicitación',
  work_accident: 'Accidente de trabajo',
  equipment_incident: 'Incidente con equipos',
  other: 'Otra',
};

export const HISTORY_EVENT_TYPES: Record<string, string> = {
  hire: 'Contratación',
  promotion: 'Ascenso',
  transfer: 'Traslado',
  salary_change: 'Cambio de salario',
  contract_change: 'Cambio de contrato',
  termination: 'Retiro',
  rehire: 'Reintegro',
  other: 'Otro',
};

export const TASK_PRIORITIES: Record<string, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  urgent: 'Urgente',
  emergency: 'Emergencia',
};

export const EMPLOYEE_TASK_STATUSES: Record<string, string> = {
  pending: 'Pendiente',
  in_progress: 'En curso',
  completed: 'Completada',
  cancelled: 'Cancelada',
  overdue: 'Vencida',
};

export const PAYROLL_PERIOD_TYPES: Record<string, string> = {
  monthly: 'Mensual',
  biweekly: 'Quincenal',
  weekly: 'Semanal',
};

export const PAYROLL_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  calculated: 'Liquidada',
  approved: 'Aprobada',
  paid: 'Pagada',
  void: 'Anulada',
};

/** Medios de pago que acepta POST /payroll-periods/:id/pay. */
export const PAYROLL_PAYMENT_METHODS: Record<string, string> = {
  bank_transfer: 'Transferencia',
  bank_deposit: 'Consignación',
  cash: 'Efectivo',
  check: 'Cheque',
  other: 'Otro',
};

export const BANK_ACCOUNT_TYPES: Record<string, string> = {
  savings: 'Ahorros',
  checking: 'Corriente',
  cash: 'Efectivo',
  other: 'Otro',
};

/** Estados de acceso de un usuario al conjunto (membresía). */
export const MEMBERSHIP_STATUSES: Record<string, string> = {
  active: 'Activo',
  invited: 'Invitado',
  suspended: 'Suspendido',
  revoked: 'Sin acceso',
  expired: 'Vencido',
};

/** Módulos del catálogo de permisos (tabla permissions), en el orden en que se muestran. */
export const PERMISSION_MODULES: Record<string, string> = {
  users: 'Usuarios',
  roles: 'Roles y permisos',
  persons: 'Personas',
  units: 'Inmuebles',
  buildings: 'Torres',
  pets: 'Mascotas',
  vehicles: 'Vehículos',
  parking: 'Parqueaderos',
  visitors: 'Visitantes',
  access: 'Control de acceso',
  packages: 'Correspondencia',
  incidents: 'Novedades de portería',
  common_areas: 'Zonas comunes',
  reservations: 'Reservas',
  invoices: 'Facturación',
  payments: 'Pagos',
  agreements: 'Acuerdos de pago',
  certificates: 'Paz y salvos',
  expenses: 'Gastos',
  budgets: 'Presupuestos',
  accounting: 'Contabilidad',
  bank_accounts: 'Cuentas bancarias',
  providers: 'Proveedores',
  contracts: 'Contratos',
  employees: 'Empleados',
  payroll: 'Nómina',
  shifts: 'Turnos',
  attendance: 'Asistencia',
  tasks: 'Tareas',
  maintenance: 'Mantenimiento',
  work_orders: 'Órdenes de trabajo',
  assets: 'Equipos',
  pqrs: 'PQRS',
  surveys: 'Encuestas',
  announcements: 'Comunicados',
  documents: 'Documentos',
  assemblies: 'Asambleas',
  votings: 'Votaciones',
  sanctions: 'Sanciones',
  map: 'Mapa',
  reports: 'Reportes',
  settings: 'Configuración',
  audit: 'Auditoría',
};

/** Acciones de los permisos: las cinco básicas y las especiales. */
export const PERMISSION_ACTIONS: Record<string, string> = {
  view: 'Ver',
  create: 'Crear',
  update: 'Editar',
  delete: 'Eliminar',
  export: 'Exportar',
  approve: 'Aprobar',
  assign: 'Asignar',
  assign_permissions: 'Asignar permisos',
  check_in: 'Registrar entrada',
  check_out: 'Registrar salida',
  confirm: 'Confirmar',
  decide: 'Decidir',
  download: 'Descargar',
  invite: 'Invitar',
  issue: 'Expedir',
  publish: 'Publicar',
  respond: 'Responder',
  reverse: 'Reversar',
  verify: 'Verificar',
  void: 'Anular',
  vote: 'Votar',
};

/** Estados de un gasto. */
export const EXPENSE_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  approved: 'Por pagar',
  partially_paid: 'Abonado',
  paid: 'Pagado',
  void: 'Anulado',
};

/** Medios con los que el conjunto paga a sus proveedores. */
export const EXPENSE_PAYMENT_METHODS: Record<string, string> = {
  bank_transfer: 'Transferencia',
  bank_deposit: 'Consignación',
  pse: 'PSE',
  check: 'Cheque',
  cash: 'Efectivo (caja menor)',
  debit_card: 'Tarjeta débito',
  credit_card: 'Tarjeta crédito',
  other: 'Otro',
};

/** Tipos de documento (documents.doc_type). */
export const DOCUMENT_TYPES_LABELS: Record<string, string> = {
  regulation: 'Reglamento',
  coexistence_manual: 'Manual de convivencia',
  assembly_minutes: 'Acta de asamblea',
  council_minutes: 'Acta del consejo',
  contract: 'Contrato',
  insurance_policy: 'Póliza de seguro',
  certificate: 'Certificado',
  legal: 'Legal',
  financial: 'Financiero',
  invoice: 'Factura',
  receipt: 'Recibo',
  plan_drawing: 'Plano',
  employee_document: 'Documento de empleado',
  owner_document: 'Documento de propietario',
  provider_document: 'Documento de proveedor',
  other: 'Otro',
};

/** Quién ve un documento. */
export const DOCUMENT_VISIBILITY: Record<string, string> = {
  all_residents: 'Todos los residentes',
  owners_only: 'Solo propietarios',
  council: 'Consejo de administración',
  admin_only: 'Solo la administración',
  restricted: 'Restringido (roles escogidos)',
};

export const DOCUMENT_STATUSES: Record<string, string> = {
  active: 'Vigente',
  expired: 'Vencido',
  archived: 'Archivado',
  superseded: 'Reemplazado',
};
