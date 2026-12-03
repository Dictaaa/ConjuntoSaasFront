import { Signal, computed, inject } from '@angular/core';
import { PermissionsService } from '../../core/context/permissions.service';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { SessionService } from '../../core/auth/session.service';
import { ActionContext, ResourceAction, ResourceConfig, flag, permissionOf } from './resource.models';

export type ResourceAccess = ReturnType<typeof injectResourceAccess>;

/**
 * Qué puede hacer el usuario con un recurso: permiso del rol + suscripción vigente para escribir
 * + reglas del propio recurso (creatable/editable/deletable, que pueden depender del registro).
 */
export function injectResourceAccess(resource: Signal<ResourceConfig>) {
  const perms = inject(PermissionsService);
  const plan = inject(PlanFeaturesService);
  const session = inject(SessionService);
  const actionContext = (): ActionContext => ({ userId: session.user()?.id ?? null, can: (p) => perms.can(p) });
  const can = (action: 'create' | 'update' | 'delete') =>
    computed(() => !plan.isReadOnly() && perms.can(permissionOf(resource(), action)));

  const createPerm = can('create');
  const updatePerm = can('update');
  const deletePerm = can('delete');

  return {
    readOnly: plan.isReadOnly,
    canCreate: computed(() => createPerm() && resource().creatable !== false && resource().form.length > 0),
    /** ¿Alguna fila podría editarse/eliminarse? (para mostrar la columna de acciones). */
    canUpdateAny: computed(() => updatePerm() && resource().editable !== false),
    canDeleteAny: computed(() => deletePerm() && resource().deletable !== false),
    canUpdate: (row: unknown) => updatePerm() && flag(resource().editable, row),
    canDelete: (row: unknown) => deletePerm() && flag(resource().deletable, row),
    canRun: (a: ResourceAction, row: unknown) =>
      (a.writes === false || !!a.link || !plan.isReadOnly()) && perms.can(a.permission) && (!a.visible || (row !== null && a.visible(row, actionContext()))),
    actionContext,
    allowed: (permission?: string | string[]) => perms.can(permission),
  };
}
