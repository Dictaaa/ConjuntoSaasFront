import { notificationLink } from '../../core/notifications/notification.service';
import { FormSection, ResourceConfig } from '../../shared/crud/resource.models';
import { assemblyRoutes } from './assemblies.routes';
import { APPROVAL_TYPES, assembliesResources, ballotOptions, pendingBallots, votingForm } from './assemblies.resources';
import { VotingResults, winnerId } from './components/voting-results-panel/voting-results-panel.component';
import { presentWithVote } from './pages/assembly-minutes/assembly-minutes.page';

const admin = assembliesResources('/admin/asambleas', { staff: true });
const portal = assembliesResources('/portal/asambleas');
const action = (res: ResourceConfig, key: string) => res.actions!.find((a) => a.key === key)!;
const visible = (res: ResourceConfig, key: string, row: any, can = (_: string | string[]) => true) => action(res, key).visible!(row, { can } as any);
const field = (sections: FormSection[], key: string) => sections.flatMap((s) => s.fields).find((f) => f.key === key);

describe('Configuración de asambleas', () => {
  it('las acciones de la asamblea siguen su ciclo: borrador → convocada → en curso → terminada', () => {
    const a = admin.assemblies;
    expect(visible(a, 'convene', { status: 'draft' })).toBeTrue();
    expect(visible(a, 'convene', { status: 'postponed' })).toBeTrue();
    expect(visible(a, 'convene', { status: 'in_progress' })).toBeFalse();
    expect(visible(a, 'start', { status: 'convened' })).toBeTrue();
    expect(visible(a, 'start', { status: 'draft' })).toBeFalse();
    expect(visible(a, 'end', { status: 'in_progress' })).toBeTrue();
    expect(visible(a, 'postpone', { status: 'convened' })).toBeTrue();
    expect(visible(a, 'postpone', { status: 'in_progress' })).toBeFalse();
    expect(visible(a, 'decision', { status: 'completed' })).toBeTrue();
    expect(visible(a, 'voting', { status: 'completed' })).toBeFalse();
    expect((a.deletable as (r: any) => boolean)({ status: 'convened' })).toBeFalse();
    expect((a.editable as (r: any) => boolean)({ status: 'completed' })).toBeFalse();
  });

  it('el acta: la administración la ve desde que inicia; el propietario, al terminar', () => {
    const a = portal.assemblies;
    expect(visible(a, 'minutes', { status: 'in_progress' }, () => false)).toBeFalse();
    expect(visible(a, 'minutes', { status: 'in_progress' })).toBeTrue();
    expect(visible(a, 'minutes', { status: 'completed' }, () => false)).toBeTrue();
    expect(action(a, 'minutes').link!({ id: 'a1' })).toEqual(['/portal/asambleas', 'a1', 'acta']);
  });

  it('solo la administración tiene pestañas (compromisos y órganos)', () => {
    expect(admin.tabs.map((t) => t.link)).toEqual(['/admin/asambleas', '/admin/asambleas/compromisos', '/admin/asambleas/organos']);
    expect(portal.tabs).toEqual([]);
    expect(portal.votings.basePath).toBe('/portal/asambleas/votaciones');
  });

  it('votar: solo con la votación abierta y algún inmueble pendiente; las opciones muestran su tipo', () => {
    const v = admin.votings;
    const myBallots = [{ unit: '101', canVote: true, voted: true }, { unit: '102', canVote: true, voted: false }, { unit: '103', canVote: false, voted: false }];
    expect(pendingBallots({ myBallots }).map((b) => b.unit)).toEqual(['102']);
    expect(visible(v, 'vote', { status: 'open', myBallots })).toBeTrue();
    expect(visible(v, 'vote', { status: 'open', myBallots: myBallots.slice(0, 1) })).toBeFalse();
    expect(visible(v, 'vote', { status: 'closed', myBallots })).toBeFalse();
    const opts = ballotOptions({ votingOptions: [{ id: 'o1', label: 'A favor', optionKind: 'choice' }, { id: 'o2', label: 'Abstención', optionKind: 'abstain' }] });
    expect(opts[0]).toEqual({ value: 'o1', label: 'A favor' });
    expect(opts[1].label).toContain('Abstención (');
  });

  it('nueva votación: el punto del orden del día solo si hay agenda; mayoría calificada y opciones según la regla', () => {
    expect(field(votingForm({}), 'agendaItemId')).toBeUndefined();
    const f = votingForm({ assemblyAgendaItems: [{ id: 'i1', itemOrder: 1, title: 'Presupuesto' }] });
    expect(field(f, 'agendaItemId')!.options).toEqual([{ value: 'i1', label: '1. Presupuesto' }] as any);
    expect(field(f, 'requiredMajorityPct')!.visibleWhen!({ votingType: 'qualified_70' })).toBeTrue();
    expect(field(f, 'requiredMajorityPct')!.visibleWhen!({ votingType: 'simple_majority' })).toBeFalse();
    for (const t of APPROVAL_TYPES) expect(field(f, 'options')!.visibleWhen!({ votingType: t })).toBeFalse();
    expect(field(f, 'options')!.visibleWhen!({ votingType: 'election' })).toBeTrue();
  });

  it('resultados: resalta el ganador de una elección o el "a favor" aprobado', () => {
    const base = { options: [{ optionId: 'yes', kind: 'choice' }, { optionId: 'no', kind: 'choice' }] } as VotingResults;
    expect(winnerId({ ...base, outcome: { result: 'approved', notes: null } })).toBe('yes');
    expect(winnerId({ ...base, outcome: { result: 'rejected', notes: null } })).toBeNull();
    expect(winnerId({ ...base, outcome: { result: 'elected', notes: null, winnerOptionId: 'no' } })).toBe('no');
  });

  it('acta: suma el coeficiente presente con voto', () => {
    expect(presentWithVote({ attendance: [{ coefficient: '1.25', hasVotingRight: true }, { coefficient: '2.5', hasVotingRight: true }, { coefficient: '9', hasVotingRight: false }] as any })).toBe(3.75);
  });

  it('rutas: compromisos y órganos solo en la administración; votaciones sin listado propio', () => {
    const adminPaths = assemblyRoutes('/admin/asambleas', { staff: true }).map((r) => r.path);
    const portalRoutes = assemblyRoutes('/portal/asambleas');
    expect(adminPaths).toContain('compromisos');
    expect(portalRoutes.map((r) => r.path)).not.toContain('compromisos');
    const votaciones = portalRoutes.find((r) => r.path === 'votaciones')!;
    expect(votaciones.children!.map((c) => c.path)).toEqual(['', ':id']);
    expect(votaciones.children![0].redirectTo).toBe('/portal/asambleas');
    // ':id/acta' debe ir antes que ':id/editar' del recurso para no confundirse.
    expect(portalRoutes.findIndex((r) => r.path === ':id/acta')).toBeLessThan(portalRoutes.findIndex((r) => r.path === ':id'));
  });

  it('las notificaciones de asambleas y compromisos llevan a su pantalla', () => {
    expect(notificationLink({ entityType: 'assemblies', entityId: 'a1' }, 'admin')).toBe('/admin/asambleas/a1');
    expect(notificationLink({ entityType: 'assembly_decisions', entityId: 'd1' }, 'admin')).toBe('/admin/asambleas/compromisos/d1');
    expect(notificationLink({ entityType: 'assemblies', entityId: 'a1' }, 'portal')).toBe('/portal/asambleas/a1');
  });

  it('el propietario se registra en asambleas virtuales y otorga poderes con el documento del apoderado', () => {
    const owner = () => false;
    expect(visible(portal.assemblies, 'self-check-in', { status: 'in_progress', modality: 'virtual', myAttendances: [] }, owner)).toBeTrue();
    expect(visible(portal.assemblies, 'self-check-in', { status: 'in_progress', modality: 'in_person', myAttendances: [] }, owner)).toBeFalse();
    expect(visible(portal.assemblies, 'self-check-in', { status: 'in_progress', modality: 'hybrid', myAttendances: [{}] }, owner)).toBeFalse();
    expect(visible(admin.assemblies, 'self-check-in', { status: 'in_progress', modality: 'virtual' })).toBeFalse(); // la administración usa "Registrar asistencia"
    expect(action(portal.assemblies, 'self-check-in').request!({ id: 'a1' }, { unitId: 'u1' }).body).toEqual({ unitId: 'u1', attendanceType: 'owner', isVirtual: true });
    expect(action(portal.assemblies, 'my-proxy').request!({ id: 'a1' }, { unitId: 'u1', proxyDocumentNumber: '123', validUntil: null }).body).toEqual({ unitId: 'u1', proxyDocumentNumber: '123' });
  });
});
