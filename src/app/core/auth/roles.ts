/** Áreas privadas de la app. Cada una tiene su shell. */
export type Area = 'admin' | 'portal' | 'gate';

/**
 * role_code (tabla `roles`) -> área. Un rol que no aparezca aquí (p. ej. roles personalizados de la
 * empresa) va a /admin, donde el menú se filtra por permisos.
 * Pendiente de confirmar: employee y provider (por ahora /admin, con menú reducido por sus permisos).
 */
const AREA_ROLES: Record<Exclude<Area, 'admin'>, readonly string[]> = {
  portal: ['resident', 'owner'],
  gate: ['security_guard', 'receptionist'],
};

export const areaForRole = (roleCode: string | null | undefined): Area => {
  if (!roleCode) return 'admin';
  if (AREA_ROLES.portal.includes(roleCode)) return 'portal';
  if (AREA_ROLES.gate.includes(roleCode)) return 'gate';
  return 'admin';
};
