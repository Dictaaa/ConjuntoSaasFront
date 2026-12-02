/** `meta` de las respuestas paginadas del backend (BaseService.list). */
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

/** Valores de filtro que acepta la query string (los vacíos no se envían). */
export type FilterValue = string | number | boolean | null | undefined;

/**
 * Query estándar de los listados (crudRouter.listQuery): page, limit (máx. 100), sort, search
 * y filtros extra por igualdad (cada módulo define cuáles acepta).
 */
export interface ListQuery {
  page: number;
  limit: number;
  sort?: SortState | null;
  search?: string;
  filters?: Record<string, FilterValue>;
}

export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

/** `{ field, direction }` → `field:desc`, formato de BaseService.parseSort. */
export const toSortParam = (s?: SortState | null): string | undefined => (s ? `${s.field}:${s.direction}` : undefined);

/** Aplana un ListQuery a los parámetros que espera el backend. */
export const toListParams = (q: ListQuery): Record<string, FilterValue> => ({
  ...(q.filters ?? {}),
  page: q.page,
  limit: q.limit,
  sort: toSortParam(q.sort),
  search: q.search?.trim() || undefined,
});
