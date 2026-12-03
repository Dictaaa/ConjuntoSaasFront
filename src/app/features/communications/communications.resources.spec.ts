import { notificationLink } from '../../core/notifications/notification.service';
import { pct } from './components/announcement-audience-panel/announcement-audience-panel.component';
import { announcementFormValues, announcementPayload, communicationsResources } from './communications.resources';
import { PREF_CHANNELS, PREF_TYPES, preferenceMatrix } from './pages/notifications-inbox/notifications-inbox.page';

describe('Configuración de comunicados', () => {
  const { announcements, templates, tabs } = communicationsResources('/admin/comunicados', { staff: true });
  const action = (key: string, res = announcements) => res.actions!.find((a) => a.key === key)!;

  it('el portal usa la misma configuración, sin pestañas y con filtro de lectura', () => {
    const portal = communicationsResources('/portal/comunicados').announcements;
    expect(portal.basePath).toBe('/portal/comunicados');
    expect(portal.filters!.map((f) => f.key)).toContain('unread');
    expect(announcements.filters!.map((f) => f.key)).not.toContain('unread');
    expect(tabs.map((t) => t.label)).toEqual(['Comunicados', 'Plantillas']);
  });

  it('convierte las listas por tipo en targets (sin duplicados ni filas vacías)', () => {
    const body = announcementPayload({
      title: 'Corte de agua',
      audienceType: 'building',
      buildingTargets: [{ buildingId: 'b1' }, { buildingId: 'b1' }, { buildingId: null }, { buildingId: 'b2' }],
    });
    expect(body['targets']).toEqual([
      { targetType: 'building', buildingId: 'b1' },
      { targetType: 'building', buildingId: 'b2' },
    ]);
    expect('buildingTargets' in body).toBeFalse();
    expect(announcementPayload({ audienceType: 'all' })['targets']).toEqual([]);
    expect(announcementPayload({ audienceType: 'custom', personTargets: [{ personId: 'p1' }] })['targets']).toEqual([{ targetType: 'custom', personId: 'p1' }]);
  });

  it('conserva la audiencia guardada que el front no sabe armar', () => {
    const body = announcementPayload({ title: 'X', audienceType: 'segment' });
    expect('audienceType' in body).toBeFalse();
    expect('targets' in body).toBeFalse();
  });

  it('audiencia por roles', () => {
    const body = announcementPayload({ title: 'X', audienceType: 'role', roleTargets: [{ roleId: 'r1' }, { roleId: 'r1' }, { roleId: 'r2' }] });
    expect(body['targets']).toEqual([{ targetType: 'role', roleId: 'r1' }, { targetType: 'role', roleId: 'r2' }]);
    expect(announcementFormValues({ audienceType: 'role', announcementTargets: [{ targetType: 'role', roleId: 'r1' }] })['roleTargets']).toEqual([{ roleId: 'r1' }]);
  });

  it('audiencia por pisos', () => {
    const body = announcementPayload({ title: 'X', audienceType: 'floor', floorTargets: [{ floorId: 'f1' }, { floorId: 'f1' }, { floorId: null }] });
    expect(body['targets']).toEqual([{ targetType: 'floor', floorId: 'f1' }]);
  });

  it('al editar reparte los destinos guardados en sus listas', () => {
    const v = announcementFormValues({ audienceType: 'unit', announcementTargets: [{ targetType: 'unit', unitId: 'u1' }, { targetType: 'unit', unitId: 'u2' }] });
    expect(v['unitTargets']).toEqual([{ unitId: 'u1' }, { unitId: 'u2' }]);
    expect(v['buildingTargets']).toEqual([]);
  });

  it('solo se edita en borrador o programado y no se elimina publicado', () => {
    const editable = announcements.editable as (r: any) => boolean;
    const deletable = announcements.deletable as (r: any) => boolean;
    expect(editable({ status: 'draft' })).toBeTrue();
    expect(editable({ status: 'published' })).toBeFalse();
    expect(deletable({ status: 'published' })).toBeFalse();
    expect(deletable({ status: 'archived' })).toBeTrue();
  });

  it('publicar, recordar y archivar según el estado', () => {
    expect(action('publish').visible!({ status: 'scheduled' })).toBeTrue();
    expect(action('publish').visible!({ status: 'published' })).toBeFalse();
    expect(action('remind').visible!({ status: 'published' })).toBeTrue();
    expect(action('archive').visible!({ status: 'draft' })).toBeFalse();
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(action('publish').confirm!({ scheduledFor: future }).confirmLabel).toBe('Programar');
    expect(action('publish').confirm!({ scheduledFor: null }).confirmLabel).toBe('Publicar');
  });

  it('resume la publicación por canal', () => {
    const res = action('publish').result!({ recipients: 40, delivery: { created: { in_app: 40, email: 12 }, skipped: { email: 28 } } }, {});
    expect(res.lines[0]).toBe('Destinatarios: 40');
    expect(res.lines[1]).toContain('En la app: 40 · Correo: 12');
    expect(res.lines[2]).toContain('Correo: 28');
    expect(action('publish').result!({ scheduled: true }, {}).title).toBe('Comunicado programado');
  });

  it('confirmar lectura solo para el destinatario que aún no confirma', () => {
    const confirm = action('confirm-read');
    expect(confirm.visible!({ requiresReadConfirmation: true, myStatus: { readConfirmedAt: null } })).toBeTrue();
    expect(confirm.visible!({ requiresReadConfirmation: true, myStatus: { readConfirmedAt: '2026-12-01' } })).toBeFalse();
    expect(confirm.visible!({ requiresReadConfirmation: true })).toBeFalse(); // personal: sin myStatus
  });

  it('plantillas: las globales se personalizan y solo las del conjunto se editan o eliminan', () => {
    const global = { id: 't1', complexId: null, code: 'invoice_issued', channel: 'email', body: 'Hola {{nombre}}', variables: ['nombre'] };
    const own = { ...global, id: 't2', complexId: 'c1' };
    expect(action('customize', templates).visible!(global)).toBeTrue();
    expect(action('edit', templates).visible!(global)).toBeFalse();
    expect((templates.deletable as (r: any) => boolean)(own)).toBeTrue();
    const req = action('customize', templates).request!(global, { body: 'Hola', variables: 'nombre, valor ,' });
    expect(req.body).toEqual(jasmine.objectContaining({ code: 'invoice_issued', channel: 'email', variables: ['nombre', 'valor'] }));
    expect(action('edit', templates).initial!(own)['variables']).toBe('nombre');
  });
});

describe('Bandeja de notificaciones', () => {
  it('enlaza cada notificación según el área', () => {
    expect(notificationLink({ entityType: 'pqrs_requests', entityId: 'p1' }, 'admin')).toBe('/admin/pqrs/p1');
    expect(notificationLink({ entityType: 'invoices', entityId: 'i1' }, 'portal')).toBe('/portal/pagos');
    expect(notificationLink({ entityType: 'payslips', entityId: 'a1' }, 'admin')).toBeNull();
    expect(notificationLink({ entityType: null, entityId: null }, 'admin')).toBeNull();
  });

  it('las preferencias sin guardar quedan activadas y las emergencias no se configuran', () => {
    const m = preferenceMatrix([{ notificationType: 'pqrs', channel: 'email', isEnabled: false }, { notificationType: 'emergency', channel: 'email', isEnabled: false }]);
    expect(PREF_TYPES).not.toContain('emergency');
    expect(m['pqrs']['email']).toBeFalse();
    expect(m['pqrs']['in_app']).toBeTrue();
    expect(Object.keys(m['announcement'])).toEqual(PREF_CHANNELS);
  });

  it('porcentaje de lectura', () => {
    expect(pct(1, 3)).toBe(33);
    expect(pct(0, 0)).toBe(0);
  });
});
