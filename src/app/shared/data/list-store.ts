import { DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable, Subject, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { ApiError, isApiError } from '../models/api-error';
import { Page } from '../models/page';
import { DEFAULT_PAGE_SIZE, FilterValue, ListQuery, PageMeta, SortState } from '../models/pagination';

export type ListFetcher<T> = (query: ListQuery) => Observable<Page<T>>;

export interface ListStoreOptions {
  limit?: number;
  sort?: SortState | null;
  filters?: Record<string, FilterValue>;
  /** Cargar al crear el store (por defecto sí). */
  autoload?: boolean;
}

/**
 * Estado de un listado paginado del backend: query (página, tamaño, orden, búsqueda, filtros),
 * filas, meta, carga y error. Cada cambio de query recarga y cancela la petición anterior.
 *
 *   readonly list = injectListStore<Unit>((q) => this.api.list('/units', q), { sort: { field: 'code', direction: 'asc' } });
 *   <app-data-table [rows]="list.rows()" [meta]="list.meta()" [loading]="list.loading()"
 *                   [sort]="list.query().sort" (sortChange)="list.setSort($event)" (pageChange)="list.setPage($event)" … />
 */
export class ListStore<T> {
  readonly query = signal<ListQuery>({ page: 1, limit: DEFAULT_PAGE_SIZE });
  readonly rows = signal<T[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly loading = signal(false);
  readonly error = signal<ApiError | null>(null);
  /** Ya terminó al menos una carga (para no mostrar "vacío" antes de la primera respuesta). */
  readonly loaded = signal(false);

  readonly hasFilters = computed(() => {
    const q = this.query();
    return !!q.search?.trim() || Object.values(q.filters ?? {}).some((v) => v !== null && v !== undefined && v !== '');
  });
  /** Sin resultados tras cargar y sin error. */
  readonly empty = computed(() => this.loaded() && !this.loading() && !this.error() && this.rows().length === 0);

  private readonly trigger$ = new Subject<ListQuery>();
  private readonly initial: ListQuery;

  constructor(private readonly fetcher: ListFetcher<T>, opts: ListStoreOptions = {}, destroyRef?: DestroyRef) {
    this.initial = { page: 1, limit: opts.limit ?? DEFAULT_PAGE_SIZE, sort: opts.sort ?? null, search: '', filters: { ...(opts.filters ?? {}) } };
    this.query.set(this.initial);

    const sub = this.trigger$
      .pipe(
        tap(() => { this.loading.set(true); this.error.set(null); }),
        switchMap((q) =>
          this.fetcher(q).pipe(
            catchError((e: unknown) => {
              this.error.set(isApiError(e) ? e : { status: 0, code: 'UNKNOWN', message: 'No se pudo cargar la información' });
              return of(null);
            }),
            finalize(() => { this.loading.set(false); this.loaded.set(true); }),
          ),
        ),
      )
      .subscribe((page) => {
        if (!page) return;
        // Si la página quedó fuera de rango (p. ej. tras borrar el último registro), salta a la última.
        if (page.data.length === 0 && page.meta.page > 1 && page.meta.pages > 0 && page.meta.page > page.meta.pages) {
          this.setPage(page.meta.pages);
          return;
        }
        this.rows.set(page.data);
        this.meta.set(page.meta);
      });
    destroyRef?.onDestroy(() => sub.unsubscribe());

    if (opts.autoload !== false) this.reload();
  }

  reload(): void {
    this.trigger$.next(this.query());
  }

  setPage(page: number): void {
    this.patch({ page: Math.max(1, page) });
  }
  setLimit(limit: number): void {
    this.patch({ limit, page: 1 });
  }
  setSort(sort: SortState | null): void {
    this.patch({ sort, page: 1 });
  }
  setSearch(search: string): void {
    if ((this.query().search ?? '') === search) return;
    this.patch({ search, page: 1 });
  }
  setFilter(key: string, value: FilterValue): void {
    this.patch({ filters: { ...(this.query().filters ?? {}), [key]: value }, page: 1 });
  }
  setFilters(filters: Record<string, FilterValue>): void {
    this.patch({ filters: { ...(this.query().filters ?? {}), ...filters }, page: 1 });
  }
  /** Limpia búsqueda y filtros (conserva tamaño de página y orden). */
  clearFilters(): void {
    this.patch({ search: '', filters: { ...(this.initial.filters ?? {}) }, page: 1 });
  }

  /** Actualiza una fila en memoria (p. ej. tras cambiar su estado) sin recargar. */
  updateRow(match: (row: T) => boolean, changes: Partial<T>): void {
    this.rows.update((rows) => rows.map((r) => (match(r) ? { ...r, ...changes } : r)));
  }

  private patch(changes: Partial<ListQuery>): void {
    this.query.update((q) => ({ ...q, ...changes }));
    this.reload();
  }
}

/** Crea un ListStore ligado al ciclo de vida del componente (usar en un contexto de inyección). */
export function injectListStore<T>(fetcher: ListFetcher<T>, opts?: ListStoreOptions): ListStore<T> {
  return new ListStore<T>(fetcher, opts, inject(DestroyRef));
}
