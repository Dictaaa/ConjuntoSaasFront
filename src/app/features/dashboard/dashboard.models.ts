import { FeatureKey } from '../../shared/models/plan-feature';
import { StatusTone } from '../../shared/ui/status-badge/status-catalog';

/** Indicador de un bloque. `value` llega formateado; null = no aplica (no se muestra). */
export interface DashStat {
  label: string;
  value: string | number | null;
  tone?: StatusTone;
  hint?: string;
  link?: string | unknown[];
}

/** Elemento de la lista de un bloque (próxima asamblea, últimos comunicados…). */
export interface DashItem {
  title: string;
  meta?: string | null;
  link?: string | unknown[] | null;
  badge?: { label: string; tone: StatusTone } | null;
}

/**
 * Bloque del tablero: se muestra solo si el backend lo devolvió (GET /dashboard/admin|portal ya filtra por permisos y plan).
 * `key` = clave del bloque en la respuesta.
 */
export interface DashboardWidget<T = any> {
  key: string;
  title: string;
  icon: string;
  /** "Ver todo". */
  link?: string;
  /** Ocupa dos columnas. */
  wide?: boolean;
  stats?: (b: T) => DashStat[];
  items?: (b: T) => DashItem[];
  /** Texto si no hay indicadores ni elementos. */
  empty?: string;
}

/** Acceso rápido (botón) sobre el tablero. */
export interface DashShortcut {
  label: string;
  icon: string;
  link: string;
  permission?: string | string[];
  feature?: FeatureKey;
  /** Crea o registra algo: se oculta si el conjunto está en solo lectura. */
  writes?: boolean;
}

export interface DashboardResponse {
  asOf: string;
  unitCount?: number;
  blocks: Record<string, any>;
}

/** Bloques que llegaron, en el orden de la configuración, con lo que hay que dibujar. */
export function visibleWidgets(widgets: DashboardWidget[], blocks: Record<string, any> | null | undefined) {
  if (!blocks) return [];
  return widgets
    .filter((w) => blocks[w.key] !== undefined && blocks[w.key] !== null)
    .map((w) => {
      const b = blocks[w.key];
      return { widget: w, stats: (w.stats?.(b) ?? []).filter((s) => s.value !== null && s.value !== undefined), items: w.items?.(b) ?? [] };
    });
}
