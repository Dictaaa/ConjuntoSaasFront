import { Routes } from '@angular/router';
import { PORTAL_MAP_ROUTES } from '../map/map.resources';
import { MY_UNITS_SOURCE } from '../../shared/catalogs/relations';
import { resourceRoutes } from '../../shared/crud/resource-routes';
import { residentVariant } from '../../shared/crud/resource-variants';
import { accessResources } from '../access/access.resources';
import { RESERVATIONS_RESOURCE } from '../common-areas/common-areas.resources';
import { PORTAL_DOCUMENTS_BASE } from '../documents/documents.constants';
import { documentRoutes } from '../documents/documents.routes';
import { assemblyRoutes } from '../assemblies/assemblies.routes';
import { communicationsResources } from '../communications/communications.resources';
import { pqrsResources } from '../pqrs/pqrs.resources';

/** Lo que el residente consulta: sus viviendas (GET /me/units) en lugar de todos los inmuebles. */
const mine = { unitId: MY_UNITS_SOURCE };
export const MY_VISITS_RESOURCE = residentVariant(accessResources('/portal/visitantes').visits, {
  basePath: '/portal/visitantes',
  swaps: mine,
  labels: { plural: 'Mis visitantes', create: 'Autorizar visita' },
});
export const MY_RESERVATIONS_RESOURCE = residentVariant(RESERVATIONS_RESOURCE, { basePath: '/portal/reservas', swaps: mine, labels: { plural: 'Mis reservas', create: 'Reservar' } });

/** /portal — residentes y propietarios */
export const PORTAL_ROUTES: Routes = [
  { path: '', title: 'Inicio', loadComponent: () => import('./pages/portal-dashboard/portal-dashboard.component').then((m) => m.PortalDashboardComponent) },
  { path: 'mi-vivienda', title: 'Mi vivienda', loadComponent: () => import('./pages/my-property/my-property.component').then((m) => m.MyPropertyComponent) },
  { path: 'pagos', title: 'Mis pagos', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/my-payments/my-payments.component').then((m) => m.MyPaymentsComponent) },
  // Visitas y reservas: la configuración de la administración con los selectores del residente (residentVariant).
  { path: 'reservas', children: resourceRoutes(MY_RESERVATIONS_RESOURCE) },
  { path: 'visitantes', children: resourceRoutes(MY_VISITS_RESOURCE) },
  // PQRS del residente: la misma configuración que usa la administración; los permisos deciden qué ve y qué puede hacer.
  { path: 'pqrs', children: resourceRoutes(pqrsResources('/portal/pqrs').tickets, { titles: { list: 'Mis PQRS', detail: 'Mi solicitud' } }) },
  // Comunicados: la misma configuración de la administración; el backend solo devuelve los publicados y dirigidos al residente.
  { path: 'comunicados', children: resourceRoutes(communicationsResources('/portal/comunicados').announcements) },
  // Asambleas: convocatorias, quórum, poderes, voto en línea y actas del propietario (misma configuración de la administración).
  { path: 'asambleas', data: { permission: 'assemblies.view', feature: 'assemblies' }, children: assemblyRoutes('/portal/asambleas') },
  { path: 'ayuda', loadChildren: () => import('../help/help.routes').then((m) => m.helpRoutes('portal')) },
  { path: 'notificaciones', title: 'Notificaciones', data: { area: 'portal' }, loadComponent: () => import('../communications/pages/notifications-inbox/notifications-inbox.page').then((m) => m.NotificationsInboxPage) },
  { path: 'mapa', data: { permission: 'map.view', feature: 'map_builder' }, children: PORTAL_MAP_ROUTES },
  { path: 'documentos', data: { permission: 'documents.view' }, children: documentRoutes(PORTAL_DOCUMENTS_BASE) },
];
