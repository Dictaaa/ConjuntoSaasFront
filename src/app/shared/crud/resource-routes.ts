import { inject } from '@angular/core';
import { CanDeactivateFn, Routes } from '@angular/router';
import { ConfirmService } from '../ui/confirm-dialog/confirm.service';
import { ResourceConfig, permissionOf } from './resource.models';

/** Páginas con formulario: si hay cambios sin guardar, se pregunta antes de salir. */
export interface HasPendingChanges {
  hasPendingChanges(): boolean;
}

export const pendingChangesGuard: CanDeactivateFn<HasPendingChanges> = (component) => {
  if (!component?.hasPendingChanges?.()) return true;
  return inject(ConfirmService).ask({
    title: '¿Salir sin guardar?',
    message: 'Los cambios que hiciste en el formulario se perderán.',
    confirmLabel: 'Salir sin guardar',
    cancelLabel: 'Seguir editando',
    tone: 'danger',
  });
};

/**
 * Rutas estándar de un recurso (relativas a donde se monten):
 *   ''           listado      (<permiso>.view)
 *   'nuevo'      crear        (<permiso>.create)
 *   ':id'        detalle      (<permiso>.view)
 *   ':id/editar' editar       (<permiso>.update)
 * La configuración llega a cada página como input `resource` (withComponentInputBinding).
 */
export function resourceRoutes(resource: ResourceConfig, opts: { titles?: { list?: string; create?: string; detail?: string; edit?: string } } = {}): Routes {
  const t = opts.titles ?? {};
  const feature = resource.feature ? { feature: resource.feature } : {};
  const list = () => import('./resource-list/resource-list.page').then((m) => m.ResourceListPage);
  const form = () => import('./resource-form/resource-form.page').then((m) => m.ResourceFormPage);
  const detail = () => import('./resource-detail/resource-detail.page').then((m) => m.ResourceDetailPage);
  return [
    { path: '', title: t.list ?? resource.labels.plural, data: { resource, permission: permissionOf(resource, 'view'), ...feature }, loadComponent: list },
    { path: 'nuevo', title: t.create ?? resource.labels.create, data: { resource, permission: permissionOf(resource, 'create'), ...feature }, loadComponent: form, canDeactivate: [pendingChangesGuard] },
    { path: ':id', title: t.detail ?? resource.labels.plural, data: { resource, permission: permissionOf(resource, 'view'), ...feature }, loadComponent: detail },
    { path: ':id/editar', title: t.edit ?? `Editar ${resource.labels.singular}`, data: { resource, permission: permissionOf(resource, 'update'), ...feature }, loadComponent: form, canDeactivate: [pendingChangesGuard] },
  ];
}
