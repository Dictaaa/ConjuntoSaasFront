/** Código de permiso del backend: `modulo.accion` (ej. 'invoices.view', 'visitors.check_in'). */
export type PermissionCode = string;

/** Uno o varios permisos: con varios basta UNO (igual que authorize() del backend). */
export type PermissionRequirement = PermissionCode | readonly PermissionCode[];
