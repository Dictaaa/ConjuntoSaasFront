import { PageMeta } from './pagination';

/** Respuesta paginada del backend: `{ data: T[], meta: { page, limit, total, pages } }`. */
export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

/** Página sin resultados (estado inicial de los listados). */
export const emptyPage = <T>(limit = 25): Page<T> => ({ data: [], meta: { page: 1, limit, total: 0, pages: 0 } });
