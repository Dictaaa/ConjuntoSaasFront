import { inject } from '@angular/core';
import { PermissionsService } from '../core/context/permissions.service';
import { PlanFeaturesService } from '../core/context/plan-features.service';
import { NavFilter } from './navigation';

/** Filtro de menú por permisos + plan. Llamar en contexto de inyección; usarlo dentro de computed() es reactivo. */
export const injectNavFilter = (): NavFilter => {
  const perms = inject(PermissionsService);
  const plan = inject(PlanFeaturesService);
  return (i) => perms.can(i.permission) && plan.enabled(i.feature);
};
