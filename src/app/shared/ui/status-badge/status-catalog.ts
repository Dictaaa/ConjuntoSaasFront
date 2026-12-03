export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusDef {
  label: string;
  tone: StatusTone;
}

/**
 * Estados de los ENUM del backend (models/generated). Un mismo código significa lo mismo en casi
 * todos los módulos; cuando no, va en DOMAIN_STATUS con el dominio como prefijo.
 */
const COMMON: Record<string, StatusDef> = {
  // Ciclo de vida
  draft: { label: 'Borrador', tone: 'neutral' },
  pending: { label: 'Pendiente', tone: 'warning' },
  pending_approval: { label: 'Por aprobar', tone: 'warning' },
  requested: { label: 'Solicitado', tone: 'warning' },
  scheduled: { label: 'Programado', tone: 'info' },
  assigned: { label: 'Asignado', tone: 'info' },
  in_progress: { label: 'En curso', tone: 'info' },
  in_review: { label: 'En revisión', tone: 'info' },
  under_review: { label: 'En revisión', tone: 'info' },
  in_process: { label: 'En trámite', tone: 'info' },
  on_hold: { label: 'En espera', tone: 'warning' },
  waiting_requester: { label: 'Esperando respuesta', tone: 'warning' },
  approved: { label: 'Aprobado', tone: 'success' },
  confirmed: { label: 'Confirmado', tone: 'success' },
  validated: { label: 'Validado', tone: 'success' },
  completed: { label: 'Completado', tone: 'success' },
  verified: { label: 'Verificado', tone: 'success' },
  resolved: { label: 'Resuelto', tone: 'success' },
  closed: { label: 'Cerrado', tone: 'neutral' },
  archived: { label: 'Archivado', tone: 'neutral' },
  rejected: { label: 'Rechazado', tone: 'danger' },
  cancelled: { label: 'Cancelado', tone: 'neutral' },
  canceled: { label: 'Cancelado', tone: 'neutral' },
  reopened: { label: 'Reabierto', tone: 'warning' },
  escalated: { label: 'Escalado', tone: 'danger' },
  postponed: { label: 'Aplazado', tone: 'warning' },
  failed: { label: 'Fallido', tone: 'danger' },
  queued: { label: 'En cola', tone: 'neutral' },
  processing: { label: 'Procesando', tone: 'info' },
  reversed: { label: 'Reversado', tone: 'danger' },
  revoked: { label: 'Revocado', tone: 'danger' },
  void: { label: 'Anulado', tone: 'neutral' },
  // Activo / inactivo
  active: { label: 'Activo', tone: 'success' },
  inactive: { label: 'Inactivo', tone: 'neutral' },
  blocked: { label: 'Bloqueado', tone: 'danger' },
  suspended: { label: 'Suspendido', tone: 'danger' },
  onboarding: { label: 'En vinculación', tone: 'info' },
  expired: { label: 'Vencido', tone: 'danger' },
  terminated: { label: 'Terminado', tone: 'neutral' },
  renewed: { label: 'Renovado', tone: 'success' },
  valid: { label: 'Vigente', tone: 'success' },
  // Suscripción
  trialing: { label: 'En prueba', tone: 'info' },
  past_due: { label: 'Pago vencido', tone: 'warning' },
  // Cartera
  issued: { label: 'Emitida', tone: 'info' },
  partially_paid: { label: 'Abonada', tone: 'warning' },
  paid: { label: 'Pagada', tone: 'success' },
  overdue: { label: 'Vencida', tone: 'danger' },
  written_off: { label: 'Castigada', tone: 'neutral' },
  in_agreement: { label: 'En acuerdo de pago', tone: 'info' },
  // Comunicados
  published: { label: 'Publicado', tone: 'success' },
  // Portería y paquetes
  preauthorized: { label: 'Preautorizado', tone: 'info' },
  expected: { label: 'Esperado', tone: 'info' },
  checked_in: { label: 'Dentro', tone: 'success' },
  checked_out: { label: 'Salió', tone: 'neutral' },
  denied: { label: 'Negado', tone: 'danger' },
  no_show: { label: 'No asistió', tone: 'neutral' },
  received: { label: 'Recibido', tone: 'info' },
  notified: { label: 'Notificado', tone: 'info' },
  delivered: { label: 'Entregado', tone: 'success' },
  returned: { label: 'Devuelto', tone: 'neutral' },
  unclaimed: { label: 'Sin reclamar', tone: 'warning' },
  lost: { label: 'Extraviado', tone: 'danger' },
  // Reservas
  in_use: { label: 'En uso', tone: 'info' },
  // Asambleas
  convened: { label: 'Convocada', tone: 'info' },
  // PQRS / incidentes
  new: { label: 'Nuevo', tone: 'info' },
  reported: { label: 'Reportado', tone: 'warning' },
  // Inmuebles
  owner_occupied: { label: 'Habitado por propietario', tone: 'success' },
  rented: { label: 'Arrendado', tone: 'info' },
  vacant: { label: 'Desocupado', tone: 'neutral' },
  for_sale: { label: 'En venta', tone: 'warning' },
  for_rent: { label: 'En arriendo', tone: 'warning' },
  under_renovation: { label: 'En remodelación', tone: 'warning' },
  unavailable: { label: 'No disponible', tone: 'neutral' },
  // Prioridades
  low: { label: 'Baja', tone: 'neutral' },
  medium: { label: 'Media', tone: 'info' },
  high: { label: 'Alta', tone: 'warning' },
  urgent: { label: 'Urgente', tone: 'danger' },
  emergency: { label: 'Emergencia', tone: 'danger' },
  critical: { label: 'Crítica', tone: 'danger' },
  // Equipos de mantenimiento
  operational: { label: 'Operativo', tone: 'success' },
  under_maintenance: { label: 'En mantenimiento', tone: 'warning' },
  out_of_service: { label: 'Fuera de servicio', tone: 'danger' },
  decommissioned: { label: 'Dado de baja', tone: 'neutral' },
  // Asistencia
  present: { label: 'Presente', tone: 'success' },
  late: { label: 'Tarde', tone: 'warning' },
  absent: { label: 'Ausente', tone: 'danger' },
  worked: { label: 'Trabajado', tone: 'success' },
};

/** Estados con otro significado según el módulo: clave `dominio.estado`. */
const DOMAIN_STATUS: Record<string, StatusDef> = {
  'payroll.calculated': { label: 'Liquidada', tone: 'info' },
  'payroll.paid': { label: 'Pagada', tone: 'success' },
  'deposit.paid': { label: 'Depósito pagado', tone: 'success' },
  'deposit.not_required': { label: 'Sin depósito', tone: 'neutral' },
  'deposit.refunded': { label: 'Devuelto', tone: 'neutral' },
  'deposit.partially_refunded': { label: 'Devuelto parcial', tone: 'warning' },
  'deposit.retained': { label: 'Retenido', tone: 'danger' },
  'sanction.charged': { label: 'Cobrada', tone: 'warning' },
  'sanction.waived': { label: 'Condonada', tone: 'neutral' },
  'sanction.assessed': { label: 'Evaluada', tone: 'info' },
  'work_order.completed': { label: 'Terminada', tone: 'success' },
  'invoice.void': { label: 'Anulada', tone: 'neutral' },
  'area.available': { label: 'Disponible', tone: 'success' },
  'area.maintenance': { label: 'En mantenimiento', tone: 'warning' },
  'area.closed': { label: 'Cerrada', tone: 'danger' },
  'area.inactive': { label: 'Inactiva', tone: 'neutral' },
  'reservation.pending': { label: 'Por aprobar', tone: 'warning' },
  'reservation.approved': { label: 'Aprobada', tone: 'success' },
  'reservation.rejected': { label: 'Rechazada', tone: 'danger' },
  'reservation.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'reservation.completed': { label: 'Finalizada', tone: 'neutral' },
  'deposit.pending': { label: 'Depósito pendiente', tone: 'warning' },
  'sla.on_track': { label: 'A tiempo', tone: 'success' },
  'sla.at_risk': { label: 'Por vencer', tone: 'warning' },
  'sla.overdue': { label: 'Vencida', tone: 'danger' },
  'sla.met': { label: 'Cumplida', tone: 'success' },
  'sla.breached': { label: 'Incumplida', tone: 'danger' },
  'sla.closed': { label: 'Cerrada', tone: 'neutral' },
  'pqrs.new': { label: 'Nueva', tone: 'info' },
  'pqrs.resolved': { label: 'Resuelta', tone: 'success' },
  'pqrs.closed': { label: 'Cerrada', tone: 'neutral' },
  'pqrs.rejected': { label: 'Rechazada', tone: 'danger' },
  'pqrs.reopened': { label: 'Reabierta', tone: 'warning' },
  'pqrs.escalated': { label: 'Escalada', tone: 'danger' },
  'severity.info': { label: 'Informativa', tone: 'neutral' },
  'alert.open': { label: 'Abierta', tone: 'danger' },
  'alert.acknowledged': { label: 'En atención', tone: 'warning' },
  'alert.resolved': { label: 'Resuelta', tone: 'success' },
  'alert.dismissed': { label: 'Descartada', tone: 'neutral' },
  'access.granted': { label: 'Permitido', tone: 'success' },
  'access.denied': { label: 'Denegado', tone: 'danger' },
  'visit.denied': { label: 'Rechazada', tone: 'danger' },
  'visit.expired': { label: 'Vencida', tone: 'neutral' },
  'visit.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'visit.preauthorized': { label: 'Preautorizada', tone: 'info' },
  'visit.expected': { label: 'Esperada', tone: 'info' },
  // Asambleas (femenino) y votaciones
  'assembly.draft': { label: 'Borrador', tone: 'neutral' },
  'assembly.convened': { label: 'Convocada', tone: 'info' },
  'assembly.in_progress': { label: 'En curso', tone: 'warning' },
  'assembly.completed': { label: 'Realizada', tone: 'success' },
  'assembly.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'assembly.postponed': { label: 'Aplazada', tone: 'warning' },
  'voting.draft': { label: 'Preparada', tone: 'neutral' },
  'voting.open': { label: 'Abierta', tone: 'warning' },
  'voting.closed': { label: 'Cerrada', tone: 'neutral' },
  'voting.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'vresult.pending': { label: 'Sin resultado', tone: 'neutral' },
  'vresult.approved': { label: 'Aprobada', tone: 'success' },
  'vresult.rejected': { label: 'No aprobada', tone: 'danger' },
  'vresult.tie': { label: 'Empate', tone: 'warning' },
  'vresult.no_quorum': { label: 'Sin quórum', tone: 'danger' },
  'proxy.pending': { label: 'Por validar', tone: 'warning' },
  'proxy.validated': { label: 'Validado', tone: 'success' },
  'proxy.rejected': { label: 'Rechazado', tone: 'danger' },
  'proxy.revoked': { label: 'Revocado', tone: 'neutral' },
  'decision.pending': { label: 'Pendiente', tone: 'warning' },
  'decision.in_progress': { label: 'En ejecución', tone: 'info' },
  'decision.completed': { label: 'Cumplida', tone: 'success' },
  'decision.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'decision.overdue': { label: 'Vencida', tone: 'danger' },
  // Solicitudes de mantenimiento (femenino)
  'mreq.open': { label: 'Abierta', tone: 'warning' },
  'mreq.reviewed': { label: 'Revisada', tone: 'info' },
  'mreq.approved': { label: 'Aprobada', tone: 'info' },
  'mreq.converted': { label: 'En orden de trabajo', tone: 'info' },
  'mreq.rejected': { label: 'Rechazada', tone: 'danger' },
  'mreq.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'mreq.closed': { label: 'Cerrada', tone: 'success' },
  // Órdenes de trabajo (femenino)
  'wo.scheduled': { label: 'Programada', tone: 'info' },
  'wo.assigned': { label: 'Asignada', tone: 'info' },
  'wo.on_hold': { label: 'En pausa', tone: 'warning' },
  'wo.completed': { label: 'Completada', tone: 'success' },
  'wo.verified': { label: 'Verificada', tone: 'success' },
  'wo.cancelled': { label: 'Cancelada', tone: 'neutral' },
  // Documentos
  'doc.active': { label: 'Vigente', tone: 'success' },
  'doc.expiring': { label: 'Por vencer', tone: 'warning' },
  'doc.expired': { label: 'Vencido', tone: 'danger' },
  'doc.archived': { label: 'Archivado', tone: 'neutral' },
  'doc.superseded': { label: 'Reemplazado', tone: 'neutral' },
  // Gastos (cuentas por pagar)
  'expense.draft': { label: 'Borrador', tone: 'neutral' },
  'expense.approved': { label: 'Por pagar', tone: 'warning' },
  'expense.partially_paid': { label: 'Abonado', tone: 'warning' },
  'expense.paid': { label: 'Pagado', tone: 'success' },
  'expense.void': { label: 'Anulado', tone: 'neutral' },
  // Usuarios del conjunto (membresías); 'pending' = invitado que aún no crea su contraseña
  'member.pending': { label: 'Sin activar', tone: 'warning' },
  'member.invited': { label: 'Invitado', tone: 'info' },
  'member.active': { label: 'Activo', tone: 'success' },
  'member.suspended': { label: 'Suspendido', tone: 'warning' },
  'member.revoked': { label: 'Sin acceso', tone: 'neutral' },
  'member.expired': { label: 'Vencido', tone: 'neutral' },
  // Suscripciones de la plataforma (femenino)
  'sub.trialing': { label: 'En prueba', tone: 'info' },
  'sub.active': { label: 'Activa', tone: 'success' },
  'sub.past_due': { label: 'En mora', tone: 'warning' },
  'sub.suspended': { label: 'Suspendida', tone: 'danger' },
  'sub.canceled': { label: 'Cancelada', tone: 'neutral' },
  'sub.expired': { label: 'Vencida', tone: 'neutral' },
  // Cuentas de usuario de la plataforma
  'user.pending': { label: 'Sin activar', tone: 'warning' },
  'user.active': { label: 'Activo', tone: 'success' },
  'user.blocked': { label: 'Bloqueado', tone: 'danger' },
  'user.disabled': { label: 'Deshabilitado', tone: 'neutral' },
  // Empleados
  'employee.active': { label: 'Activo', tone: 'success' },
  'employee.on_vacation': { label: 'En vacaciones', tone: 'info' },
  'employee.on_leave': { label: 'En licencia', tone: 'info' },
  'employee.suspended': { label: 'Suspendido', tone: 'danger' },
  'employee.terminated': { label: 'Retirado', tone: 'neutral' },
  // Contratos laborales
  'contract.active': { label: 'Vigente', tone: 'success' },
  'contract.cancelled': { label: 'Anulado', tone: 'neutral' },
  // Turnos programados
  'shift.swapped': { label: 'Cambiado', tone: 'neutral' },
  // Asistencia
  'attendance.late': { label: 'Llegó tarde', tone: 'warning' },
  'attendance.justified_absence': { label: 'Ausencia justificada', tone: 'info' },
  'attendance.rest_day': { label: 'Descanso', tone: 'neutral' },
  'attendance.holiday': { label: 'Festivo', tone: 'neutral' },
  // Solicitudes de RR. HH. (permisos, horas extra) y tareas (femenino)
  'hrreq.pending': { label: 'Pendiente', tone: 'warning' },
  'hrreq.approved': { label: 'Aprobada', tone: 'success' },
  'hrreq.rejected': { label: 'Rechazada', tone: 'danger' },
  'hrreq.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'task.completed': { label: 'Completada', tone: 'success' },
  'task.cancelled': { label: 'Cancelada', tone: 'neutral' },
  'task.overdue': { label: 'Vencida', tone: 'danger' },
  // Nómina (femenino)
  'payroll.approved': { label: 'Aprobada', tone: 'success' },
  'payroll.void': { label: 'Anulada', tone: 'neutral' },
};

/** Convierte `in_progress` → "In progress" para estados que aún no están en el catálogo. */
const humanize = (code: string) => {
  const s = code.replace(/[_-]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function statusDef(code: string | null | undefined, domain?: string): StatusDef {
  if (!code) return { label: '—', tone: 'neutral' };
  return (domain && DOMAIN_STATUS[`${domain}.${code}`]) || COMMON[code] || { label: humanize(code), tone: 'neutral' };
}
