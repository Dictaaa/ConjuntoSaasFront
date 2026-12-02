import { Injectable, computed, inject } from '@angular/core';
import { SessionService } from '../auth/session.service';
import { ComplexContextService } from './complex-context.service';
import { PermissionRequirement } from '../../shared/models/permission';

/**
 * Permisos efectivos del usuario en el conjunto activo (vienen de GET /context).
 * Solo sirve para mostrar/ocultar UI: la autorización real la hace el backend con authorize().
 */
@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly ctx = inject(ComplexContextService);
  private readonly session = inject(SessionService);

  readonly isPlatformAdmin = computed(() => !!this.session.user()?.isPlatformAdmin || !!this.ctx.access()?.isPlatformAdmin);
  private readonly codes = computed(() => new Set(this.ctx.access()?.permissions ?? []));

  /** true si tiene AL MENOS UNO de los permisos (o si no se pide ninguno). Reactivo: úsalo en templates/computed. */
  can(required: PermissionRequirement | null | undefined): boolean {
    if (!required || required.length === 0) return true;
    if (this.isPlatformAdmin()) return true;
    const codes = this.codes();
    return typeof required === 'string' ? codes.has(required) : required.some((c) => codes.has(c));
  }
}
