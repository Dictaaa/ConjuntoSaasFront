import { RESERVATIONS_RESOURCE } from './common-areas.resources';
import { scheduleRows, schedulesBody } from './components/area-rules-panel/area-rules-panel.component';
import { groupByArea } from './pages/reservations-agenda/reservations-agenda.page';

const action = (key: string) => RESERVATIONS_RESOURCE.actions!.find((a) => a.key === key)!;

describe('Zonas comunes', () => {
  it('horario: lunes a domingo, "24:00" como hasta medianoche y solo los días abiertos al guardar', () => {
    const rows = scheduleRows([
      { dayOfWeek: 1, openTime: '08:00:00', closeTime: '22:00:00' },
      { dayOfWeek: 6, openTime: '10:00:00', closeTime: '24:00' },
    ]);
    expect(rows.length).toBe(7);
    expect(rows[0]).toEqual({ day: 1, open: true, from: '08:00', to: '22:00', untilMidnight: false });
    expect(rows[5].untilMidnight).toBeTrue();
    expect(rows[6].open).toBeFalse();
    expect(schedulesBody(rows)).toEqual([
      { dayOfWeek: 1, openTime: '08:00', closeTime: '22:00' },
      { dayOfWeek: 6, openTime: '10:00', closeTime: '24:00' },
    ]);
  });

  it('agenda: agrupa por zona, ordena por hora y omite rechazadas o canceladas', () => {
    const groups = groupByArea([
      { id: '2', reservationNumber: 'R2', startsAt: '2026-12-02T20:00:00Z', endsAt: '2026-12-02T22:00:00Z', attendeesCount: 10, purpose: null, status: 'approved', commonArea: { id: 'a', name: 'Salón' } },
      { id: '1', reservationNumber: 'R1', startsAt: '2026-12-02T15:00:00Z', endsAt: '2026-12-02T17:00:00Z', attendeesCount: 4, purpose: null, status: 'pending', commonArea: { id: 'a', name: 'Salón' } },
      { id: '3', reservationNumber: 'R3', startsAt: '2026-12-02T14:00:00Z', endsAt: '2026-12-02T15:00:00Z', attendeesCount: 2, purpose: null, status: 'cancelled', commonArea: { id: 'b', name: 'BBQ' } },
    ]);
    expect(groups.map((g) => g.area)).toEqual(['Salón']);
    expect(groups[0].items.map((r) => r.id)).toEqual(['1', '2']);
  });

  it('reservas: acciones según estado y depósito', () => {
    expect(action('approve').visible!({ status: 'pending' })).toBeTrue();
    expect(action('check-out').visible!({ status: 'in_use' })).toBeTrue();
    expect(action('deposit-paid').visible!({ status: 'approved', depositStatus: 'pending' })).toBeTrue();
    expect(action('deposit-settle').visible!({ status: 'approved', depositStatus: 'paid' })).toBeFalse();
    expect(action('deposit-settle').visible!({ status: 'completed', depositStatus: 'paid' })).toBeTrue();
  });

  it('invitados: arranca con la lista actual y la reemplaza con PUT', () => {
    const guests = action('guests');
    const row = { id: 'r1', status: 'approved', reservationGuests: [{ fullName: 'Ana' }] };
    expect(guests.initial!(row)).toEqual({ guests: [{ fullName: 'Ana' }] });
    expect(guests.request!(row, {})).toEqual({ method: 'put', path: '/reservations/r1/guests', body: { guests: [] } });
  });

  it('resolver daño: solo daños abiertos y el id va en la ruta', () => {
    const resolve = action('resolve-damage');
    const row = { id: 'r1', reservationDamages: [{ id: 'd1', description: 'Silla rota', status: 'reported' }, { id: 'd2', description: 'Vidrio', status: 'charged' }] };
    expect(resolve.visible!(row)).toBeTrue();
    const form = typeof resolve.form === 'function' ? resolve.form(row) : resolve.form!;
    expect(form[0].fields[0].options!.map((o) => o.value)).toEqual(['d1']);
    expect(resolve.request!(row, { damageId: 'd1', action: 'waive' })).toEqual({ method: 'post', path: '/reservations/r1/damages/d1/resolve', body: { action: 'waive' } });
  });
});
