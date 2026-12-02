import { Routes } from '@angular/router';

/** /admin/comunicados (las notificaciones propias van en /admin/notificaciones, sin permiso especial) */
export const COMMUNICATIONS_ROUTES: Routes = [
  { path: '', title: 'Comunicados', loadComponent: () => import('./pages/announcements-list/announcements-list.component').then((m) => m.AnnouncementsListComponent) },
  { path: 'nuevo', title: 'Nuevo comunicado', data: { permission: 'announcements.create' }, loadComponent: () => import('./pages/announcement-create/announcement-create.component').then((m) => m.AnnouncementCreateComponent) },
  { path: 'plantillas', title: 'Plantillas de mensajes', data: { permission: 'settings.view' }, loadComponent: () => import('./pages/message-templates/message-templates.component').then((m) => m.MessageTemplatesComponent) },
];
