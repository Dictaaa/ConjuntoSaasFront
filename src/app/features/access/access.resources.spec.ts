import { flag } from '../../shared/crud/resource.models';
import { accessResources, visitPayload } from './access.resources';

describe('Configuración de Portería', () => {
  const gate = accessResources('/gate', { scanner: true });
  const admin = accessResources('/admin/porteria');
  const action = (key: string, res = gate.visits) => res.actions!.find((a) => a.key === key)!;

  it('arma las rutas de cada área a partir de la base', () => {
    expect(gate.visits.basePath).toBe('/gate/visitas');
    expect(admin.alerts.basePath).toBe('/admin/porteria/alertas');
    expect(gate.tabs[0].link).toBe('/gate/escaner');
    expect(admin.tabs.some((t) => t.link.endsWith('/escaner'))).toBeFalse();
    expect((gate.onSite.rowLink as (r: unknown) => unknown)({ id: 'v1' })).toEqual(['/gate/visitas', 'v1']);
  });

  it('al crear anida los datos del visitante y pone la placa en mayúsculas', () => {
    const body = visitPayload(
      { unitId: 'u1', visitType: 'guest', visitorDocumentType: 'CC', visitorDocumentNumber: '123456', visitorFullName: 'Ana Ruiz', vehiclePlate: 'abc123' },
      'create',
    );
    expect(body).toEqual({
      unitId: 'u1',
      visitType: 'guest',
      vehiclePlate: 'ABC123',
      visitor: { documentType: 'CC', documentNumber: '123456', fullName: 'Ana Ruiz' },
    });
    expect(visitPayload({ notes: 'x' }, 'edit')).toEqual({ notes: 'x' });
  });

  it('quien autorizó es obligatorio solo en ingresos sin preautorización', () => {
    const field = gate.visits.form.flatMap((s) => s.fields).find((f) => f.key === 'authorizedByPersonId')!;
    expect(field.permission).toBe('visitors.check_in');
    expect(field.requiredWhen!({ authorizationMethod: 'preauthorized' })).toBeFalse();
    expect(field.requiredWhen!({ authorizationMethod: 'intercom' })).toBeTrue();
  });

  it('acciones según el estado de la visita', () => {
    const waiting = { id: 'v1', status: 'preauthorized' };
    const inside = { id: 'v2', status: 'checked_in' };
    expect(action('check-in').visible!(waiting)).toBeTrue();
    expect(action('check-in').visible!(inside)).toBeFalse();
    expect(action('check-out').visible!(inside)).toBeTrue();
    expect(action('check-out').inList).toBeTrue();
    expect(action('check-in').request!(waiting, { vehiclePlate: 'xyz12' }).body).toEqual({ vehiclePlate: 'XYZ12' });
    expect(flag(gate.visits.editable, waiting)).toBeTrue();
    expect(flag(gate.visits.editable, inside)).toBeFalse();
    expect(gate.onSite.actions!.map((a) => a.key)).toEqual(['check-out']);
  });

  it('alertas: sin detalle, se atienden y cierran desde el listado', () => {
    expect(gate.alerts.rowLink).toBeNull();
    const resolve = action('resolve', gate.alerts);
    expect(resolve.inList).toBeTrue();
    expect(resolve.visible!({ status: 'acknowledged' })).toBeTrue();
    expect(resolve.visible!({ status: 'resolved' })).toBeFalse();
  });
});
