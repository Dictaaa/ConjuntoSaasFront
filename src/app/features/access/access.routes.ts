import { Routes } from '@angular/router';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { accessResources } from './access.resources';

/**
 * Rutas de portería para un área (/admin/porteria o /gate): las configuraciones se arman con la
 * ruta base del área para que listados, detalles y acciones enlacen dentro de la misma área.
 */
function accessRoutes(base: string, home: 'visitas' | 'escaner'): Routes {
  const r = accessResources(base, { scanner: true });
  return [
    { path: '', pathMatch: 'full', redirectTo: home },
    {
      path: 'escaner',
      title: 'Ingreso con QR',
      data: { permission: 'visitors.check_in', tabs: r.tabs, visitsPath: r.visits.basePath },
      loadComponent: () => import('./pages/qr-check-in/qr-check-in.page').then((m) => m.QrCheckInPage),
    },
    { path: 'visitas', children: resourceRoutes(r.visits) },
    { path: 'dentro', children: resourceRoutes(r.onSite).slice(0, 1) },
    { path: 'directorio', children: resourceRoutes(r.visitors) },
    { path: 'alertas', children: resourceRoutes(r.alerts).slice(0, 2) },        // listado y reportar (no hay detalle)
    { path: 'historial', children: resourceRoutes(r.events).slice(0, 1) },
    { path: 'puntos', children: resourceRoutes(r.accessPoints) },
    // Rutas anteriores
    { path: 'visitantes', redirectTo: 'visitas' },
    { path: 'visitantes/nuevo', redirectTo: 'visitas/nuevo' },
  ];
}

/** /admin/porteria */
export const ACCESS_ADMIN_ROUTES: Routes = accessRoutes('/admin/porteria', 'visitas');

/** /gate */
export const ACCESS_GATE_ROUTES: Routes = accessRoutes('/gate', 'escaner');
