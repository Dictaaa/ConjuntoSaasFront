import { Signal, computed, inject } from '@angular/core';
import { PermissionsService } from '../../core/context/permissions.service';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { ResourceConfig, permissionOf } from './resource.models';

/** Qué puede hacer el usuario con un recurso (permiso + suscripción vigente para escribir). */
export function injectResourceAccess(resource: Signal<ResourceConfig>) {
  const perms = inject(PermissionsService);
  const plan = inject(PlanFeaturesService);
  const write = (action: 'create' | 'update' | 'delete') =>
    computed(() => !plan.isReadOnly() && perms.can(permissionOf(resource(), action)));
  return {
    canCreate: write('create'),
    canUpdate: write('update'),
    canDelete: computed(() => resource().deletable !== false && !plan.isReadOnly() && perms.can(permissionOf(resource(), 'delete'))),
    readOnly: plan.isReadOnly,
  };
}
