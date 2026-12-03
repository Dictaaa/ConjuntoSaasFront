import { PERMISSION_ACTIONS, PERMISSION_MODULES } from '../../../../shared/catalogs/labels';

/** Permiso del catálogo (GET /permissions). `assignable`: el usuario actual lo tiene y por eso puede concederlo. */
export interface PermissionDef {
  code: string;
  module: string;
  action: string;
  description?: string | null;
  assignable: boolean;
}

/** Las cinco acciones de cada módulo (columnas de la matriz); el resto son especiales. */
export const BASIC_ACTIONS = ['view', 'create', 'update', 'delete', 'export'] as const;

export interface MatrixRow {
  module: string;
  label: string;
  /** Una celda por acción básica (null si el módulo no la tiene). */
  basic: (PermissionDef | null)[];
  special: PermissionDef[];
  all: PermissionDef[];
}

const moduleOrder = Object.keys(PERMISSION_MODULES);
const rank = (m: string) => (moduleOrder.includes(m) ? moduleOrder.indexOf(m) : moduleOrder.length);

export const actionLabel = (a: string): string => PERMISSION_ACTIONS[a] ?? a;

/** Agrupa el catálogo por módulo, en el orden de PERMISSION_MODULES (los desconocidos al final, por nombre). */
export function groupCatalog(catalog: PermissionDef[]): MatrixRow[] {
  const byModule = new Map<string, PermissionDef[]>();
  for (const p of catalog) byModule.set(p.module, [...(byModule.get(p.module) ?? []), p]);
  return [...byModule.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([module, perms]) => ({
      module,
      label: PERMISSION_MODULES[module] ?? module,
      basic: BASIC_ACTIONS.map((a) => perms.find((p) => p.action === a) ?? null),
      special: perms.filter((p) => !(BASIC_ACTIONS as readonly string[]).includes(p.action)).sort((a, b) => actionLabel(a.action).localeCompare(actionLabel(b.action))),
      all: perms,
    }));
}

/**
 * Marca o desmarca todo un módulo. Solo cambia lo que el usuario puede conceder: lo demás queda como estaba
 * (quitar un permiso que no se tiene sí se permite, igual que en el backend).
 */
export function toggleModule(value: string[], row: MatrixRow, on: boolean): string[] {
  const set = new Set(value);
  for (const p of row.all) {
    if (on && p.assignable) set.add(p.code);
    if (!on) set.delete(p.code);
  }
  return [...set].sort();
}

/** Marca un permiso; al marcar crear/editar/eliminar/exportar también marca "ver", y al quitar "ver" quita el resto del módulo. */
export function togglePermission(value: string[], row: MatrixRow, p: PermissionDef, on: boolean): string[] {
  const set = new Set(value);
  const view = row.basic[0];
  if (on) {
    set.add(p.code);
    if (view && p !== view && view.assignable) set.add(view.code);
  } else {
    set.delete(p.code);
    if (p === view) for (const x of row.all) set.delete(x.code);
  }
  return [...set].sort();
}

/** Estado de un módulo para su casilla general: todos, algunos o ninguno. */
export function moduleState(value: Set<string>, row: MatrixRow): 'all' | 'some' | 'none' {
  const n = row.all.filter((p) => value.has(p.code)).length;
  return n === 0 ? 'none' : n === row.all.length ? 'all' : 'some';
}

/** Excepciones de un usuario respecto a su rol: lo que tiene sin que el rol lo dé, y lo que el rol da pero se le quitó. */
export function overridesFrom(rolePermissions: string[], value: string[]): { grant: string[]; revoke: string[] } {
  const role = new Set(rolePermissions);
  const mine = new Set(value);
  return { grant: value.filter((c) => !role.has(c)).sort(), revoke: rolePermissions.filter((c) => !mine.has(c)).sort() };
}

export function sameCodes(a: string[], b: string[]): boolean {
  const set = new Set(a);
  return set.size === new Set(b).size && b.every((c) => set.has(c));
}
