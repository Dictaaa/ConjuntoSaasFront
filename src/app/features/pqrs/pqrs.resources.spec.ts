import { ActionContext } from '../../shared/crud/resource.models';
import { buildThread } from './components/pqrs-thread-panel/pqrs-thread-panel.component';
import { pqrsResources, statusForm } from './pqrs.resources';

const staff: ActionContext = { userId: 'u-staff', can: () => true };
const resident: ActionContext = { userId: 'u-res', can: (p) => p !== 'pqrs.assign' };

describe('Configuración de PQRS', () => {
  const { tickets, categories, tabs } = pqrsResources('/admin/pqrs', { staffTabs: true });
  const action = (key: string, res = tickets) => res.actions!.find((a) => a.key === key)!;

  it('el portal usa la misma configuración sin pestañas del personal', () => {
    const portal = pqrsResources('/portal/pqrs');
    expect(portal.tickets.basePath).toBe('/portal/pqrs');
    expect(portal.tabs).toEqual([]);
    expect(tabs.map((t) => t.label)).toEqual(['Solicitudes', 'Indicadores', 'Categorías']);
  });

  it('cambiar estado ofrece solo las transiciones válidas (sin "reabrir")', () => {
    const opts = (s: string) => statusForm(s)[0].fields[0].options!.map((o) => o.value);
    expect(opts('waiting_requester')).toEqual(['in_progress', 'resolved', 'closed']);
    expect(opts('resolved')).toEqual(['closed']);
    expect(action('status').visible!({ status: 'closed' })).toBeFalse();
    const summary = statusForm('new')[0].fields.find((f) => f.key === 'resolutionSummary')!;
    expect(summary.requiredWhen!({ status: 'resolved' })).toBeTrue();
  });

  it('asignarme usa el usuario actual y se oculta si ya es el responsable', () => {
    const row = { id: 't1', status: 'new', assignedToUserId: null };
    expect(action('assign-me').visible!(row, staff)).toBeTrue();
    expect(action('assign-me').visible!({ ...row, assignedToUserId: 'u-staff' }, staff)).toBeFalse();
    expect(action('assign-me').request!(row, {}, staff).body).toEqual({ userId: 'u-staff' });
  });

  it('cerrar y calificar son del solicitante; la calificación va como número', () => {
    expect(action('close').visible!({ status: 'resolved' }, resident)).toBeTrue();
    expect(action('close').visible!({ status: 'resolved' }, staff)).toBeFalse();
    expect(action('rate').visible!({ status: 'closed', satisfactionRating: 4 }, resident)).toBeFalse();
    expect(action('rate').request!({ id: 't1' }, { rating: '5', comment: 'Bien' }).body).toEqual({ rating: 5, comment: 'Bien' });
  });

  it('categorías: sin detalle, se editan desde la fila con sus valores', () => {
    expect(categories.rowLink).toBeNull();
    const edit = action('edit', categories);
    expect(edit.inList).toBeTrue();
    expect(edit.initial!({ name: 'Seguridad', defaultSlaHours: 48 })).toEqual(jasmine.objectContaining({ name: 'Seguridad' }));
    expect(edit.request!({ id: 'c1' }, { name: 'Ruido' }).body).toEqual({ defaultSlaHours: null, name: 'Ruido' });
  });

  it('la conversación une respuestas, comentarios y estados en orden', () => {
    const thread = buildThread(
      {
        responses: [{ id: 'r1', responseText: 'Revisamos', isFinal: false, respondedBy: 'u-staff', sentAt: '2026-12-02T10:00:00Z' }],
        comments: [
          { id: 'c1', body: 'Sigue igual', isInternal: false, authorUserId: 'u-res', authorPersonId: 'p1', createdAt: '2026-12-02T12:00:00Z' },
          { id: 'c2', body: 'Llamar al contratista', isInternal: true, authorUserId: 'u-staff', authorPersonId: null, createdAt: '2026-12-02T11:00:00Z' },
        ],
        history: [{ from: null, to: 'new', at: '2026-12-02T09:00:00Z', notes: null }],
      },
      'u-res',
    );
    expect(thread.map((e) => e.kind)).toEqual(['status', 'response', 'comment', 'comment']);
    expect(thread[1]).toEqual(jasmine.objectContaining({ who: 'Administración' }));
    expect(thread[3]).toEqual(jasmine.objectContaining({ who: 'Tú', mine: true }));
  });
});
