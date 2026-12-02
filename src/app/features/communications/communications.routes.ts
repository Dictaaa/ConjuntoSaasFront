import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { communicationsResources } from './communications.resources';

const r = communicationsResources('/admin/comunicados', { staff: true });

/** /admin/comunicados — comunicados y plantillas salen del motor CRUD (communications.resources.ts). */
export const COMMUNICATIONS_ROUTES: Routes = [
  // Plantillas: listado y crear (no hay GET /:id: se editan desde el listado).
  { path: 'plantillas', children: resourceRoutes(r.templates).slice(0, 2) },
  ...resourceRoutes(r.announcements),
];
