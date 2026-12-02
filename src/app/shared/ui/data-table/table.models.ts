export type ColumnType = 'text' | 'money' | 'number' | 'percent' | 'date' | 'datetime' | 'status' | 'boolean';

export interface TableColumn<T = unknown> {
  /** Identificador de la columna y, si no hay `value`, ruta del campo (admite `unit.code`). */
  key: string;
  header: string;
  type?: ColumnType;
  /** Valor calculado (tiene prioridad sobre `key`). */
  value?: (row: T) => unknown;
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
}

/** Lee `a.b.c` de un objeto. */
export const readPath = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, k) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[k] : undefined), obj);

export const cellValue = <T>(row: T, col: TableColumn<T>): unknown => (col.value ? col.value(row) : readPath(row, col.key));
