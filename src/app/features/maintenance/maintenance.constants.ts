/** Estados abiertos de una orden de trabajo (backend: workOrders.service OPEN). */
export const WO_OPEN = ['draft', 'scheduled', 'assigned', 'in_progress', 'on_hold'];

/** Estados en que se pueden marcar tareas (backend: toggleTask). */
export const TASK_TOGGLE_STATUSES = ['assigned', 'scheduled', 'in_progress', 'on_hold'];

/** Estados cerrados: la orden ya no admite costos. */
export const WO_CLOSED = ['verified', 'cancelled'];
