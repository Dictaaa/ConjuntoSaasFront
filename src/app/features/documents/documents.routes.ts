import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { ADMIN_DOCUMENTS_BASE } from './documents.constants';
import { documentsResources } from './documents.resources';

/** Rutas de documentos para una ruta base: la administración agrega las categorías. */
export function documentRoutes(base: string, opts: { staff?: boolean } = {}): Routes {
  const { documents, categories } = documentsResources(base, opts);
  return [
    ...(opts.staff ? [{ path: 'categorias', children: resourceRoutes(categories) }] : []),
    ...resourceRoutes(documents),
  ];
}

/** /admin/documentos */
export const DOCUMENTS_ROUTES: Routes = documentRoutes(ADMIN_DOCUMENTS_BASE, { staff: true });
