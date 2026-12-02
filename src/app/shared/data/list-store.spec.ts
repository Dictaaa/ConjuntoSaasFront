import { Subject, of, throwError } from 'rxjs';
import { Page } from '../models/page';
import { ListQuery } from '../models/pagination';
import { ListStore } from './list-store';

interface Row { id: string }

const page = (rows: Row[], p = 1, total = rows.length, limit = 25): Page<Row> => ({
  data: rows,
  meta: { page: p, limit, total, pages: Math.ceil(total / limit) },
});

describe('ListStore', () => {
  it('carga al crearse y expone filas, meta y estado', () => {
    const store = new ListStore<Row>(() => of(page([{ id: 'a' }, { id: 'b' }])));
    expect(store.rows().length).toBe(2);
    expect(store.meta()?.total).toBe(2);
    expect(store.loading()).toBeFalse();
    expect(store.loaded()).toBeTrue();
    expect(store.empty()).toBeFalse();
  });

  it('buscar, filtrar u ordenar vuelve a la página 1', () => {
    const calls: ListQuery[] = [];
    const store = new ListStore<Row>((q) => { calls.push(q); return of(page([], q.page)); });
    store.setPage(3);
    store.setSearch('torre');
    expect(store.query().page).toBe(1);
    store.setPage(2);
    store.setFilter('status', 'active');
    expect(store.query().page).toBe(1);
    expect(store.query().filters).toEqual({ status: 'active' });
    store.setPage(2);
    store.setSort({ field: 'code', direction: 'desc' });
    expect(calls.at(-1)).toEqual(jasmine.objectContaining({ page: 1, sort: { field: 'code', direction: 'desc' } }));
    expect(store.hasFilters()).toBeTrue();
    store.clearFilters();
    expect(store.hasFilters()).toBeFalse();
  });

  it('no repite la petición si la búsqueda no cambió', () => {
    let count = 0;
    const store = new ListStore<Row>(() => { count++; return of(page([])); });
    store.setSearch('');
    expect(count).toBe(1);
  });

  it('una respuesta vieja no pisa a la nueva (cancela la anterior)', () => {
    const responses: Subject<Page<Row>>[] = [];
    const store = new ListStore<Row>(() => { const s = new Subject<Page<Row>>(); responses.push(s); return s; });
    store.setSearch('b');
    responses[1].next(page([{ id: 'nuevo' }])); responses[1].complete();
    responses[0].next(page([{ id: 'viejo' }]));
    expect(store.rows().map((r) => r.id)).toEqual(['nuevo']);
  });

  it('guarda el error y deja de cargar', () => {
    const store = new ListStore<Row>(() => throwError(() => ({ status: 500, code: 'X', message: 'Falló' })));
    expect(store.error()?.message).toBe('Falló');
    expect(store.loading()).toBeFalse();
    expect(store.empty()).toBeFalse();
  });

  it('si la página quedó fuera de rango salta a la última', () => {
    const calls: number[] = [];
    const store = new ListStore<Row>((q) => {
      calls.push(q.page);
      return of(q.page === 5 ? page([], 5, 30) : page([{ id: 'x' }], q.page, 30));
    }, { autoload: false });
    store.setPage(5);
    expect(calls).toEqual([5, 2]);
    expect(store.query().page).toBe(2);
    expect(store.rows().length).toBe(1);
  });
});
