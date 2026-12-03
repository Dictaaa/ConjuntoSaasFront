import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { assembliesResources } from './assemblies.resources';

/**
 * Rutas de asambleas, iguales en la administración y el portal: cambian la base y lo que la configuración
 * muestra según `staff` (pestañas, compromisos y órganos solo en la administración). Los permisos deciden el resto.
 * Las votaciones no tienen listado propio: se ven desde la asamblea, así que su raíz vuelve a la lista de asambleas.
 */
export function assemblyRoutes(base: string, opts: { staff?: boolean } = {}): Routes {
  const r = assembliesResources(base, opts);
  const feature = { feature: 'assemblies' };
  const votingDetail = resourceRoutes(r.votings, { titles: { detail: 'Votación' } }).find((x) => x.path === ':id')!;
  return [
    ...(opts.staff
      ? [
          { path: 'compromisos', children: resourceRoutes(r.decisions) },
          { path: 'organos', children: resourceRoutes(r.governingBody) },
        ]
      : []),
    { path: 'votaciones', children: [{ path: '', pathMatch: 'full' as const, redirectTo: base }, votingDetail] },
    {
      path: ':id/acta',
      title: 'Acta',
      data: { permission: 'assemblies.view', ...feature },
      loadComponent: () => import('./pages/assembly-minutes/assembly-minutes.page').then((m) => m.AssemblyMinutesPage),
    },
    ...resourceRoutes(r.assemblies, { titles: { detail: 'Asamblea' } }),
  ];
}

/** /admin/asambleas — el wrapper en app.routes exige el permiso y la funcionalidad 'assemblies' del plan. */
export const ASSEMBLIES_ROUTES: Routes = assemblyRoutes('/admin/asambleas', { staff: true });
