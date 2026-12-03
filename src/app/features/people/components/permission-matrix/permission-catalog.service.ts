import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionDef } from './permission-matrix';

/**
 * Catálogo de permisos (GET /permissions). Se guarda por conjunto porque `assignable` depende de los permisos que el usuario
 * tiene en el conjunto activo.
 */
@Injectable({ providedIn: 'root' })
export class PermissionCatalogService {
  private readonly api = inject(ApiService);
  private readonly ctx = inject(ComplexContextService);
  private key: string | null = null;
  private cache$: Observable<PermissionDef[]> | null = null;

  catalog(): Observable<PermissionDef[]> {
    const key = this.ctx.complexId();
    if (!this.cache$ || this.key !== key) {
      this.key = key;
      // GET /permissions responde { data, meta }: se lee como listado.
      this.cache$ = this.api.list<PermissionDef>('/permissions').pipe(map((p) => p.data), shareReplay({ bufferSize: 1, refCount: true }));
    }
    return this.cache$;
  }
}
