import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import { ComplexContextService } from '../../core/context/complex-context.service';
import { FieldOption, RelationSource } from './resource.models';

export interface LookupOption extends FieldOption {
  description?: string | null;
}

const toOption = (src: RelationSource) => (row: any): LookupOption => ({
  value: row.id,
  label: src.label(row),
  description: src.description?.(row) ?? null,
});

/**
 * Opciones de relaciones (torres, personas, inmuebles) para selects y filtros.
 * Los catálogos cortos se cachean por conjunto; se invalidan al guardar en ese endpoint.
 */
@Injectable({ providedIn: 'root' })
export class LookupService {
  private readonly api = inject(ApiService);
  private readonly ctx = inject(ComplexContextService);
  private readonly cache = new Map<string, Observable<LookupOption[]>>();

  /** Hasta 100 opciones (modo 'select'), cacheadas. */
  options(src: RelationSource): Observable<LookupOption[]> {
    const key = `${this.ctx.complexId()}|${src.endpoint}|${JSON.stringify(src.params ?? {})}`;
    let obs = this.cache.get(key);
    if (!obs) {
      obs = this.api.list<any>(src.endpoint, { ...(src.params ?? {}), limit: 100 }).pipe(
        map((p) => p.data.map(toOption(src))),
        catchError(() => { this.cache.delete(key); return of([]); }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.cache.set(key, obs);
    }
    return obs;
  }

  /** Búsqueda por texto (modo 'search'): no se cachea. */
  search(src: RelationSource, term: string, limit = 20): Observable<LookupOption[]> {
    return this.api.list<any>(src.endpoint, { ...(src.params ?? {}), search: term.trim() || undefined, limit })
      .pipe(map((p) => p.data.map(toOption(src))));
  }

  /** Una opción por id (para mostrar el valor actual de un campo de búsqueda). */
  byId(src: RelationSource, id: string): Observable<LookupOption | null> {
    return this.api.get<any>(`${src.endpoint}/${id}`).pipe(map(toOption(src)), catchError(() => of(null)));
  }

  /** Tras crear/editar/eliminar en un endpoint, sus catálogos se vuelven a pedir. */
  invalidate(endpoint: string): void {
    for (const k of [...this.cache.keys()]) if (k.split('|')[1] === endpoint) this.cache.delete(k);
  }
}
