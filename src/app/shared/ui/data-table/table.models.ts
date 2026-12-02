import { formatDate, formatMoney, formatNumber, formatPercent } from '../../format/format';
import { statusDef } from '../status-badge/status-catalog';

export type ColumnType = 'text' | 'money' | 'number' | 'percent' | 'date' | 'datetime' | 'status' | 'boolean';

export interface TableColumn<T = unknown> {
  /** Identificador de la columna y, si no hay `value`, ruta del campo (admite `unit.code`). */
  key: string;
  header: string;
  type?: ColumnType;
  /** Valor calculado (tiene prioridad sobre `key`). */
  value?: (row: T) => unknown;
  /** Traduce valores de un enum: { apartment: 'Apartamento' }. */
  labels?: Record<string, string>;
  /** Permite ordenar por esta columna en el backend (debe estar en sortFields del servicio). */
  sortable?: boolean;
  /** Campo de orden en el backend si es distinto de `key`. */
  sortField?: string;
  align?: 'start' | 'center' | 'end';
  /** Ancho CSS (ej. '120px', '20%'). */
  width?: string;
  /** Dominio para traducir el estado (ver status-catalog). */
  statusDomain?: string;
  /** En móvil, título de la tarjeta (por defecto la primera columna). */
  primary?: boolean;
  /** Ocultar en pantallas pequeñas (datos secundarios). */
  hideOnMobile?: boolean;
  /** Sufijo tras el número (ej. ' m²', ' %'). */
  suffix?: string;
  /** En tablas del detalle: la celda es un enlace. */
  link?: (row: T) => string | unknown[] | null;
}

/** Lee `a.b.c` de un objeto. */
export const readPath = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, k) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[k] : undefined), obj);

export const cellValue = <T>(row: T, col: TableColumn<T>): unknown => (col.value ? col.value(row) : readPath(row, col.key));

const EMPTY = '—';

/** Texto de una celda según el tipo de la columna (lo usan la tabla, el detalle y la exportación). */
export function formatCell<T>(row: T, col: TableColumn<T>, timeZone: string): string {
  const v = cellValue(row, col);
  if (v === null || v === undefined || v === '') return EMPTY;
  const withSuffix = (s: string) => (s && col.suffix ? s + col.suffix : s) || EMPTY;
  switch (col.type) {
    case 'money': return formatMoney(v) || EMPTY;
    case 'number': return withSuffix(formatNumber(v, 4));
    case 'percent': return formatPercent(v) || EMPTY;
    case 'date': return formatDate(v, 'date', timeZone) || EMPTY;
    case 'datetime': return formatDate(v, 'datetime', timeZone) || EMPTY;
    case 'boolean': return v === true ? 'Sí' : v === false ? 'No' : EMPTY;
    case 'status': return statusDef(String(v), col.statusDomain).label;
    default: return col.labels?.[String(v)] ?? withSuffix(String(v));
  }
}
