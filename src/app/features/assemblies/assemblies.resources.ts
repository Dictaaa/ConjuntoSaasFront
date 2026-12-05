import { ActionContext, FieldDef, FormSection, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { ASSEMBLIES_SOURCE, MY_OWNED_UNITS_SOURCE, PERSONS_SOURCE, UNITS_SOURCE } from '../../shared/catalogs/relations';
import {
  ASSEMBLY_MODALITIES,
  ASSEMBLY_STATUSES,
  ASSEMBLY_TYPES,
  ATTENDANCE_TYPES,
  DECISION_STATUSES,
  DECISION_TRANSITIONS,
  GOVERNING_POSITIONS,
  OPTION_KINDS,
  VOTE_BASES,
  VOTING_RESULTS,
  VOTING_TYPES,
  activeStatus,
} from '../../shared/catalogs/labels';
import { AssemblyAttendancePanelComponent } from './components/assembly-attendance-panel/assembly-attendance-panel.component';
import { AssemblyOutcomesPanelComponent } from './components/assembly-outcomes-panel/assembly-outcomes-panel.component';
import { AssemblyProxiesPanelComponent } from './components/assembly-proxies-panel/assembly-proxies-panel.component';
import { AssemblyQuorumPanelComponent } from './components/assembly-quorum-panel/assembly-quorum-panel.component';
import { VotingControlPanelComponent } from './components/voting-control-panel/voting-control-panel.component';
import { VotingResultsPanelComponent } from './components/voting-results-panel/voting-results-panel.component';

/**
 * Asambleas de propietarios (backend: modules/assemblies, Ley 675 de 2001). La misma configuración sirve a la
 * administración (/admin/asambleas) y a los propietarios (/portal/asambleas): el backend oculta los borradores
 * y los datos del personal, y los permisos deciden las acciones.
 *   assemblies.update = administración · votings.create/update = manejo de votaciones · assemblies.vote = propietario
 */

const STAFF = 'assemblies.update';
const VOTING_STAFF = 'votings.update';
/** Estados en que todavía se prepara la asamblea (orden del día, poderes, votaciones). */
const PREPARING = ['draft', 'convened', 'postponed'];
/** Votaciones de aprobación: el backend crea "A favor / En contra / Abstención" si no se envían opciones. */
/** Acciones propias del propietario: las ve quien vota pero no administra (la administración tiene las suyas). */
const ownerCan = (ctx?: ActionContext) => !ctx?.can(STAFF);

export const APPROVAL_TYPES = ['simple_majority', 'qualified_70', 'unanimity', 'coefficient_majority'];

const personName = (p: { fullName?: string } | null | undefined) => p?.fullName ?? null;
const agendaItem: FieldDef[] = [
  { key: 'title', label: 'Punto', type: 'text', required: true, minLength: 3, maxLength: 255 },
  { key: 'requiresVote', label: 'Se vota', type: 'boolean', default: false },
];
const agendaField = (minItems = 0): FieldDef => ({
  key: 'agenda',
  label: 'Orden del día',
  type: 'array',
  full: true,
  minItems,
  maxItems: 60,
  addLabel: 'Agregar punto',
  itemFields: agendaItem,
});

/** Formulario de una votación nueva (los puntos del orden del día salen de la asamblea). */
export function votingForm(assembly: any): FormSection[] {
  const agenda = (assembly.assemblyAgendaItems ?? []) as { id: string; itemOrder: number; title: string }[];
  return [
    {
      title: 'Votación',
      fields: [
        { key: 'title', label: 'Qué se vota', type: 'text', required: true, minLength: 3, maxLength: 255, full: true, placeholder: 'Ej. Aprobación del presupuesto 2027' },
        ...(agenda.length
          ? [{ key: 'agendaItemId', label: 'Punto del orden del día', type: 'select' as const, options: agenda.map((a) => ({ value: a.id, label: `${a.itemOrder}. ${a.title}` })) }]
          : []),
        { key: 'votingType', label: 'Regla de decisión', help: 'Qué se necesita para aprobar este punto. La mayoría de decisiones se toman con más del 50 % de los coeficientes presentes, pero algunas exigen el 70 % de todos los coeficientes, como reformar el reglamento o ciertas cuotas extraordinarias (Ley 675 de 2001, arts. 45 y 46).', type: 'select', options: optionsOf(VOTING_TYPES), default: 'simple_majority', required: true, full: true },
        {
          key: 'requiredMajorityPct',
          label: 'Mayoría requerida',
          type: 'decimal',
          min: 50.000001,
          max: 100,
          suffix: '%',
          default: 70,
          visibleWhen: (v) => v['votingType'] === 'qualified_70',
          hint: 'Ley 675: 70 % del coeficiente total para reformas al reglamento, cambios de destinación, etc.',
        },
        {
          key: 'voteBasis',
          label: 'Cómo se cuenta',
          type: 'select',
          options: optionsOf(VOTE_BASES),
          default: 'coefficient',
          // Por inmueble o por persona solo aplica a mayoría simple, elección o consulta.
          visibleWhen: (v) => ['simple_majority', 'election', 'informative'].includes(v['votingType']),
        },
        { key: 'isSecret', label: 'Voto secreto (no se muestra quién votó qué)', type: 'boolean', default: false, full: true },
        { key: 'legalBasis', label: 'Fundamento', type: 'text', maxLength: 255, full: true, placeholder: 'Ej. Ley 675 de 2001, art. 46' },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 5000, full: true },
      ],
    },
    {
      title: 'Opciones',
      description: 'En las votaciones de aprobación se crean solas: "A favor", "En contra" y "Abstención".',
      fields: [
        {
          key: 'options',
          label: 'Opciones o candidatos',
          type: 'array',
          full: true,
          minItems: 2,
          maxItems: 40,
          addLabel: 'Agregar opción',
          visibleWhen: (v) => !APPROVAL_TYPES.includes(v['votingType']),
          itemFields: [
            { key: 'label', label: 'Opción', type: 'text', required: true, maxLength: 200 },
            { key: 'optionKind', label: 'Tipo', type: 'select', options: optionsOf(OPTION_KINDS), default: 'choice', required: true },
            { key: 'candidatePersonId', label: 'Candidato', type: 'relation', relation: PERSONS_SOURCE },
          ],
        },
      ],
    },
  ];
}

/** Opciones elegibles de una votación como select. */
export const ballotOptions = (voting: any) =>
  ((voting.votingOptions ?? []) as { id: string; label: string; optionKind: string }[]).map((o) => ({
    value: o.id,
    label: o.optionKind === 'choice' ? o.label : `${o.label} (${OPTION_KINDS[o.optionKind] ?? o.optionKind})`,
  }));

/** Inmuebles por los que el propietario puede votar todavía. */
export const pendingBallots = (voting: any) => ((voting.myBallots ?? []) as { unit: string; canVote: boolean; voted: boolean }[]).filter((b) => b.canVote && !b.voted);

export interface AssembliesResources {
  tabs: ResourceTab[];
  assemblies: ResourceConfig;
  votings: ResourceConfig;
  decisions: ResourceConfig;
  governingBody: ResourceConfig;
}

export function assembliesResources(base: string, opts: { staff?: boolean } = {}): AssembliesResources {
  const tabs: ResourceTab[] = opts.staff
    ? [
        { label: 'Asambleas', link: base, permission: 'assemblies.view', exact: true },
        { label: 'Compromisos', link: `${base}/compromisos`, permission: 'assemblies.view' },
        { label: 'Consejo y cargos', link: `${base}/organos`, permission: 'assemblies.view' },
      ]
    : [];

  const generalSections: FormSection[] = [
    {
      title: 'Asamblea',
      fields: [
        { key: 'title', label: 'Título', type: 'text', required: true, minLength: 3, maxLength: 200, full: true, placeholder: 'Ej. Asamblea general ordinaria 2027' },
        { key: 'assemblyType', label: 'Tipo', type: 'select', options: optionsOf(ASSEMBLY_TYPES), default: 'ordinary', createOnly: true },
        { key: 'modality', label: 'Modalidad', type: 'select', options: optionsOf(ASSEMBLY_MODALITIES), default: 'in_person' },
        { key: 'fiscalYear', label: 'Año del ejercicio', help: 'Año cuyas cuentas y presupuesto se revisan en esta asamblea.', type: 'number', min: 2000, max: 2100 },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 5000, full: true },
      ],
    },
    {
      title: 'Convocatoria',
      description: 'Ordinaria: 15 días hábiles de antelación. Extraordinaria: 5 días calendario. Se valida al convocar.',
      fields: [
        { key: 'firstCallAt', label: 'Primera convocatoria', help: 'Fecha y hora de la asamblea. Para decidir se necesita quórum: propietarios que sumen más del 50 % de los coeficientes.', type: 'datetime', required: true },
        { key: 'secondCallAt', label: 'Segunda convocatoria', help: 'Si en la primera convocatoria no hay quórum, la ley permite una segunda reunión (el tercer día hábil siguiente, a las 8:00 p. m.) que decide con cualquier número de propietarios (Ley 675 de 2001, art. 41).', type: 'datetime', hint: 'Si no hay quórum, desde esta hora basta con dos propietarios' },
        {
          key: 'quorumRequiredPct',
          label: 'Quórum requerido',
          type: 'decimal',
          min: 0,
          max: 100,
          suffix: '%',
          hint: 'Vacío: más del 50 % de los coeficientes',
          visibleWhen: (v) => v['assemblyType'] !== 'second_call',
        },
        { key: 'location', label: 'Lugar', type: 'text', maxLength: 255, full: true, requiredWhen: (v) => v['modality'] === 'in_person' },
        {
          key: 'meetingUrl',
          label: 'Enlace de la reunión',
          type: 'text',
          maxLength: 500,
          full: true,
          pattern: /^https?:\/\/\S+$/,
          messages: { pattern: 'Debe ser un enlace (https://…)' },
          requiredWhen: (v) => v['modality'] === 'virtual' || v['modality'] === 'hybrid',
          visibleWhen: (v) => v['modality'] !== 'in_person',
        },
      ],
    },
    {
      title: 'Mesa directiva',
      fields: [
        { key: 'presidentPersonId', label: 'Presidente', type: 'relation', relation: PERSONS_SOURCE },
        { key: 'secretaryPersonId', label: 'Secretario', type: 'relation', relation: PERSONS_SOURCE },
        { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 5000, full: true },
      ],
    },
  ];

  const assemblies: ResourceConfig = {
    endpoint: '/assemblies',
    permission: 'assemblies',
    feature: 'assemblies',
    icon: 'groups',
    basePath: base,
    tabs,
    labels: { singular: 'asamblea', plural: 'Asambleas', withArticle: 'la asamblea', create: 'Nueva asamblea' },
    searchPlaceholder: 'Buscar por número o título',
    emptyMessage: opts.staff
      ? 'Prepara la asamblea, convócala con la antelación legal, registra asistencia y poderes, vota por coeficiente y genera el acta.'
      : 'Aquí verás las asambleas a las que te convoquen.',
    exportName: 'asambleas',
    defaultSort: { field: 'firstCallAt', direction: 'desc' },
    columns: [
      { key: 'assemblyNumber', header: 'Número', sortable: true, primary: true },
      { key: 'title', header: 'Título' },
      { key: 'assemblyType', header: 'Tipo', labels: ASSEMBLY_TYPES, hideOnMobile: true },
      { key: 'modality', header: 'Modalidad', labels: ASSEMBLY_MODALITIES, hideOnMobile: true },
      { key: 'firstCallAt', header: 'Fecha', type: 'datetime', sortable: true },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'assembly' },
    ],
    filters: [
      { key: 'status', label: 'Estado', type: 'select', options: optionsOf(ASSEMBLY_STATUSES), permission: STAFF },
      { key: 'assemblyType', label: 'Tipo', type: 'select', options: optionsOf(ASSEMBLY_TYPES) },
    ],
    form: [...generalSections, { title: 'Orden del día', fields: [agendaField()] }],
    editForm: generalSections,
    editable: (r) => PREPARING.includes(r.status),
    deletable: (r) => r.status === 'draft',

    title: (r) => r.title,
    subtitle: (r) => [r.assemblyNumber, ASSEMBLY_TYPES[r.assemblyType], ASSEMBLY_MODALITIES[r.modality]].filter(Boolean).join(' · '),
    status: (r) => r.status,
    statusDomain: 'assembly',
    detail: [
      {
        title: 'Convocatoria',
        fields: [
          { key: 'firstCallAt', header: 'Primera convocatoria', type: 'datetime' },
          { key: 'secondCallAt', header: 'Segunda convocatoria', type: 'datetime' },
          { key: 'location', header: 'Lugar' },
          { key: 'meetingUrl', header: 'Enlace de la reunión' },
          { key: 'convenedAt', header: 'Convocada el', type: 'datetime' },
          { key: 'description', header: 'Descripción' },
        ],
      },
      {
        title: opts.staff ? 'Desarrollo' : 'Mi participación',
        fields: opts.staff
          ? [
              { key: 'presidentPerson', header: 'Presidente', value: (r: any) => personName(r.presidentPerson) },
              { key: 'secretaryPerson', header: 'Secretario', value: (r: any) => personName(r.secretaryPerson) },
              { key: 'quorumRequiredPct', header: 'Quórum requerido', value: (r: any) => (r.assemblyType === 'second_call' ? 'Dos propietarios' : r.quorumRequiredPct != null ? `${Number(r.quorumRequiredPct)} %` : 'Más del 50 %') },
              { key: 'totalUnitsSnapshot', header: 'Inmuebles convocados', type: 'number' },
              { key: 'startedAt', header: 'Inició', type: 'datetime' },
              { key: 'quorumReachedAt', header: 'Quórum alcanzado', type: 'datetime' },
              { key: 'endedAt', header: 'Terminó', type: 'datetime' },
              { key: 'notes', header: 'Notas' },
            ]
          : [
              {
                key: 'myAttendances',
                header: 'Registrado por',
                value: (r: any) => ((r.myAttendances ?? []) as any[]).map((a) => `${a.unit?.code}${a.hasVotingRight ? '' : ' (sin voto)'}`).join(', ') || null,
              },
              { key: 'startedAt', header: 'Inició', type: 'datetime' },
              { key: 'endedAt', header: 'Terminó', type: 'datetime' },
            ],
      },
    ],
    detailTables: [
      {
        title: 'Orden del día',
        rows: (r) => r.assemblyAgendaItems,
        emptyMessage: 'Aún no tiene orden del día.',
        columns: [
          { key: 'itemOrder', header: '#', width: '3rem' },
          { key: 'title', header: 'Punto' },
          { key: 'requiresVote', header: 'Se vota', type: 'boolean' },
        ],
      },
    ],
    detailPanels: [
      { component: AssemblyQuorumPanelComponent, permission: STAFF },
      { component: AssemblyAttendancePanelComponent, permission: STAFF },
      AssemblyOutcomesPanelComponent,
      AssemblyProxiesPanelComponent,
    ],
    actions: [
      {
        key: 'convene',
        label: 'Convocar',
        icon: 'campaign',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => r.status === 'draft' || r.status === 'postponed',
        formTitle: 'Convocar asamblea',
        submitLabel: 'Convocar',
        form: [
          {
            title: 'Convocatoria',
            description:
              'Se valida la antelación legal, que los coeficientes sumen 100 % y que haya orden del día y lugar o enlace. Se congela el censo de inmuebles y coeficientes.',
            fields: [{ key: 'notify', label: 'Avisar a todos los propietarios y residentes (app, correo y push)', type: 'boolean', default: true, full: true }],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/convene`, body }),
        result: (res) => ({
          title: 'Asamblea convocada',
          lines: [
            `Inmuebles convocados: ${res?.assembly?.totalUnitsSnapshot ?? '—'}`,
            res?.notified ? `Personas avisadas: ${res.notified.persons ?? 0}` : 'No se enviaron avisos.',
          ],
        }),
      },
      {
        key: 'agenda',
        label: 'Orden del día',
        icon: 'format_list_numbered',
        scope: 'row',
        permission: STAFF,
        visible: (r) => PREPARING.includes(r.status),
        formTitle: 'Orden del día',
        submitLabel: 'Guardar orden del día',
        initial: (r) => ({ agenda: (r.assemblyAgendaItems ?? []).map((a: any) => ({ title: a.title, requiresVote: !!a.requiresVote })) }),
        form: [{ title: 'Puntos', description: 'No se puede cambiar si ya hay votaciones creadas.', fields: [agendaField(1)] }],
        request: (r, body) => ({ method: 'put', path: `/assemblies/${r.id}/agenda`, body: { items: body['agenda'] } }),
        successMessage: () => 'Orden del día guardado',
      },
      {
        key: 'start',
        label: 'Iniciar asamblea',
        icon: 'play_arrow',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => r.status === 'convened',
        confirm: () => ({ title: '¿Iniciar la asamblea?', message: 'Se registra la hora de inicio y el quórum de ese momento.', confirmLabel: 'Iniciar' }),
        request: (r) => ({ method: 'post', path: `/assemblies/${r.id}/start` }),
        successMessage: () => 'Asamblea en curso',
      },
      {
        key: 'attendance',
        label: 'Registrar asistencia',
        icon: 'how_to_reg',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => r.status === 'convened' || r.status === 'in_progress',
        formTitle: 'Registrar asistencia',
        submitLabel: 'Registrar',
        form: (r) => [
          {
            title: 'Asistente',
            description: 'El derecho a voto se calcula solo: un inmueble con cartera vencida tiene voz pero no voto.',
            fields: [
              { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, required: true },
              { key: 'attendanceType', label: 'Asiste como', help: 'Propietario: el dueño en persona. Apoderado: alguien que va en su nombre con un poder firmado. Representante legal: cuando el dueño es una empresa.', type: 'select', options: optionsOf(ATTENDANCE_TYPES), default: 'owner', required: true },
              { key: 'attendeePersonId', label: 'Persona', type: 'relation', relation: PERSONS_SOURCE, required: true, hint: 'Propietario vigente, o apoderado con poder validado' },
              ...(r.modality !== 'in_person' ? [{ key: 'isVirtual', label: 'Asiste de forma virtual', type: 'boolean' as const, default: r.modality === 'virtual' }] : []),
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/attendances`, body }),
        successMessage: (res) =>
          `${res?.attendance?.unit?.code ?? 'Inmueble'} registrado${res?.attendance?.hasVotingRight === false ? ' (sin voto)' : ''}. Quórum: ${res?.quorum?.presentPct ?? 0} %`,
      },
      {
        key: 'proxy',
        label: 'Registrar poder',
        icon: 'assignment_ind',
        scope: 'row',
        permission: STAFF,
        visible: (r) => ['draft', 'convened', 'in_progress'].includes(r.status),
        formTitle: 'Registrar poder',
        submitLabel: 'Registrar',
        form: [
          {
            title: 'Poder',
            description: 'Queda "por validar": el apoderado solo puede registrarse cuando la administración lo valida.',
            fields: [
              { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE, required: true },
              { key: 'grantorPersonId', label: 'Otorga (propietario)', type: 'relation', relation: PERSONS_SOURCE, required: true },
              { key: 'proxyPersonId', label: 'Apoderado', help: 'Persona que el propietario autoriza, con un poder, para asistir y votar en su nombre.', type: 'relation', relation: PERSONS_SOURCE, required: true },
              { key: 'validUntil', label: 'Válido hasta', type: 'date' },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/proxies`, body }),
        successMessage: () => 'Poder registrado. Falta validarlo.',
      },
      // ---------- el propietario (sin permiso de administración) ----------
      {
        key: 'self-check-in',
        label: 'Registrar mi asistencia',
        icon: 'how_to_reg',
        scope: 'row',
        tone: 'primary',
        permission: 'assemblies.vote',
        visible: (r, ctx) => ownerCan(ctx) && ['convened', 'in_progress'].includes(r.status) && r.modality !== 'in_person' && !(r.myAttendances ?? []).length,
        formTitle: 'Registrar mi asistencia',
        submitLabel: 'Registrarme',
        form: [
          {
            title: 'Asistencia virtual',
            description: 'Te registras como propietario de la vivienda. Si tienes varias, regístrate por cada una.',
            fields: [{ key: 'unitId', label: 'Vivienda', type: 'relation', relation: MY_OWNED_UNITS_SOURCE, required: true }],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/attendances`, body: { unitId: body['unitId'], attendanceType: 'owner', isVirtual: true } }),
        result: (res) => ({
          title: 'Asistencia registrada',
          lines: [res?.hasVotingRight === false ? 'Quedaste registrado sin derecho a voto.' : 'Quedaste registrado con derecho a voto.'],
          warnings: res?.hasVotingRight === false && res?.votingRestrictionReason ? [res.votingRestrictionReason] : [],
        }),
      },
      {
        key: 'my-proxy',
        label: 'Otorgar poder',
        icon: 'assignment_ind',
        scope: 'row',
        permission: 'assemblies.vote',
        visible: (r, ctx) => ownerCan(ctx) && ['convened', 'draft'].includes(r.status),
        formTitle: 'Otorgar poder',
        submitLabel: 'Otorgar',
        form: [
          {
            title: 'Poder',
            description: 'Si no vas a asistir, otra persona puede representar tu vivienda. Debe estar registrada en el conjunto; la administración valida el poder.',
            fields: [
              { key: 'unitId', label: 'Vivienda', type: 'relation', relation: MY_OWNED_UNITS_SOURCE, required: true },
              { key: 'proxyDocumentNumber', label: 'Documento del apoderado', type: 'text', required: true, minLength: 3, maxLength: 30 },
              { key: 'validUntil', label: 'Válido hasta', type: 'date' },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/proxies`, body: Object.fromEntries(Object.entries(body).filter(([, v]) => v !== null && v !== '')) }),
        successMessage: () => 'Poder otorgado. La administración lo validará.',
      },
      {
        key: 'voting',
        label: 'Nueva votación',
        icon: 'how_to_vote',
        scope: 'row',
        permission: 'votings.create',
        visible: (r) => ['draft', 'convened', 'in_progress', 'postponed'].includes(r.status),
        formTitle: 'Nueva votación',
        submitLabel: 'Crear votación',
        form: votingForm,
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/votings`, body }),
        successMessage: () => 'Votación creada. Ábrela cuando la asamblea esté en curso.',
      },
      {
        key: 'decision',
        label: 'Registrar compromiso',
        icon: 'task',
        scope: 'row',
        permission: STAFF,
        visible: (r) => ['in_progress', 'completed'].includes(r.status),
        formTitle: 'Registrar compromiso',
        submitLabel: 'Registrar',
        form: [
          {
            title: 'Compromiso',
            description: 'Lo aprobado en una votación queda como compromiso automáticamente.',
            fields: [
              { key: 'title', label: 'Compromiso', type: 'text', required: true, minLength: 3, maxLength: 255, full: true },
              { key: 'description', label: 'Detalle', type: 'textarea', maxLength: 5000, full: true },
              { key: 'responsiblePersonId', label: 'Responsable', type: 'relation', relation: PERSONS_SOURCE },
              { key: 'dueDate', label: 'Fecha límite', type: 'date' },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/decisions`, body }),
        successMessage: () => 'Compromiso registrado',
      },
      {
        key: 'minutes',
        label: 'Ver acta',
        icon: 'description',
        scope: 'row',
        permission: 'assemblies.view',
        // Los propietarios la ven al terminar; la administración desde que inicia.
        visible: (r, ctx) => r.status === 'completed' || (r.status === 'in_progress' && !!ctx?.can(STAFF)),
        link: (r) => [base, r.id, 'acta'],
      },
      {
        key: 'end',
        label: 'Terminar asamblea',
        icon: 'stop',
        scope: 'row',
        permission: STAFF,
        visible: (r) => r.status === 'in_progress',
        confirm: () => ({ title: '¿Terminar la asamblea?', message: 'Cierra las votaciones abiertas antes de terminar. Queda registrado el quórum final.', confirmLabel: 'Terminar' }),
        request: (r) => ({ method: 'post', path: `/assemblies/${r.id}/end` }),
        successMessage: () => 'Asamblea terminada. El acta ya está disponible.',
      },
      {
        key: 'postpone',
        label: 'Aplazar',
        icon: 'event_repeat',
        scope: 'row',
        permission: STAFF,
        visible: (r) => r.status === 'convened',
        formTitle: 'Aplazar asamblea',
        submitLabel: 'Aplazar',
        form: [{ title: 'Motivo', description: 'Después edita las fechas y vuelve a convocar.', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/postpone`, body }),
        successMessage: () => 'Asamblea aplazada',
      },
      {
        key: 'cancel',
        label: 'Cancelar',
        icon: 'cancel',
        scope: 'row',
        tone: 'danger',
        permission: STAFF,
        visible: (r) => PREPARING.includes(r.status),
        formTitle: 'Cancelar asamblea',
        submitLabel: 'Cancelar asamblea',
        form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
        request: (r, body) => ({ method: 'post', path: `/assemblies/${r.id}/cancel`, body }),
        successMessage: () => 'Asamblea cancelada',
      },
    ],
  };

  // Votaciones: no hay listado propio (se ven desde su asamblea); la ruta es solo el detalle.
  const votings: ResourceConfig = {
    endpoint: '/votings',
    permission: 'votings',
    permissions: { view: ['votings.view', 'assemblies.view'] },
    feature: 'assemblies',
    icon: 'how_to_vote',
    basePath: `${base}/votaciones`,
    labels: { singular: 'votación', plural: 'Votaciones', withArticle: 'la votación', create: 'Nueva votación' },
    creatable: false,
    editable: false,
    deletable: false,
    columns: [],
    form: [],
    title: (r) => r.title,
    subtitle: (r) =>
      [VOTING_TYPES[r.votingType]?.split(' (')[0], r.voteBasis !== 'coefficient' ? VOTE_BASES[r.voteBasis] : null, r.isSecret ? 'Secreta' : null].filter(Boolean).join(' · '),
    status: (r) => r.status,
    statusDomain: 'voting',
    detail: [
      {
        title: 'Votación',
        fields: [
          { key: 'votingType', header: 'Regla', labels: VOTING_TYPES },
          { key: 'voteBasis', header: 'Conteo', labels: VOTE_BASES },
          { key: 'requiredMajorityPct', header: 'Mayoría requerida', value: (r: any) => (r.requiredMajorityPct ? `${Number(r.requiredMajorityPct)} %` : null) },
          { key: 'legalBasis', header: 'Fundamento' },
          { key: 'description', header: 'Descripción' },
          { key: 'assemblyId', header: 'Asamblea', value: () => 'Ver asamblea', link: (r: any) => [base, r.assemblyId] },
        ],
      },
      {
        title: 'Resultado',
        fields: [
          { key: 'result', header: 'Resultado', type: 'status', statusDomain: 'vresult', value: (r: any) => (r.status === 'closed' ? r.result : null) },
          { key: 'resultNotes', header: 'Detalle' },
          { key: 'openedAt', header: 'Abierta', type: 'datetime' },
          { key: 'closedAt', header: 'Cerrada', type: 'datetime' },
          { key: 'myBallots', header: 'Mis inmuebles', value: (r: any) => ballotsSummary(r.myBallots) },
        ],
      },
    ],
    detailPanels: [VotingResultsPanelComponent, { component: VotingControlPanelComponent, permission: VOTING_STAFF }],
    actions: [
      {
        key: 'vote',
        label: 'Votar',
        icon: 'how_to_vote',
        scope: 'row',
        tone: 'primary',
        permission: 'assemblies.vote',
        visible: (r) => r.status === 'open' && pendingBallots(r).length > 0,
        formTitle: 'Votar',
        submitLabel: 'Enviar voto',
        form: (r) => [
          {
            title: r.title,
            description: `Tu voto cuenta por: ${pendingBallots(r).map((b) => b.unit).join(', ')}. No se puede cambiar después.`,
            fields: [{ key: 'optionId', label: 'Tu voto', type: 'select', required: true, options: ballotOptions(r), full: true }],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/votings/${r.id}/vote`, body }),
        successMessage: (res) => `Voto registrado por ${(res?.units ?? []).join(', ') || 'tu inmueble'}`,
      },
      {
        key: 'open',
        label: 'Abrir votación',
        icon: 'lock_open',
        scope: 'row',
        tone: 'primary',
        permission: VOTING_STAFF,
        visible: (r) => r.status === 'draft',
        confirm: () => ({ title: '¿Abrir la votación?', message: 'La asamblea debe estar en curso y con quórum.', confirmLabel: 'Abrir' }),
        request: (r) => ({ method: 'post', path: `/votings/${r.id}/open` }),
        successMessage: () => 'Votación abierta',
      },
      {
        key: 'close',
        label: 'Cerrar y contar',
        icon: 'lock',
        scope: 'row',
        tone: 'primary',
        permission: VOTING_STAFF,
        visible: (r) => r.status === 'open',
        confirm: () => ({ title: '¿Cerrar la votación?', message: 'Ya no se reciben votos y se calcula el resultado con el quórum de este momento.', confirmLabel: 'Cerrar' }),
        request: (r) => ({ method: 'post', path: `/votings/${r.id}/close` }),
        result: (res) => ({
          title: `Resultado: ${VOTING_RESULTS[res?.results?.outcome?.result] ?? 'registrado'}`,
          lines: [res?.results?.outcome?.notes, res?.decisionId ? 'Se creó el compromiso correspondiente.' : null].filter(Boolean) as string[],
          items: ((res?.results?.options ?? []) as any[]).map((o) => ({ label: o.label, value: `${o.votes} voto(s) · ${o.pctOfCast} %` })),
        }),
      },
      {
        key: 'cancel',
        label: 'Cancelar votación',
        icon: 'cancel',
        scope: 'row',
        tone: 'danger',
        permission: VOTING_STAFF,
        visible: (r) => r.status === 'draft' || r.status === 'open',
        formTitle: 'Cancelar votación',
        submitLabel: 'Cancelar votación',
        form: [{ title: 'Motivo', fields: [{ key: 'reason', label: 'Motivo', type: 'textarea', required: true, minLength: 3, maxLength: 500, full: true }] }],
        request: (r, body) => ({ method: 'post', path: `/votings/${r.id}/cancel`, body }),
        successMessage: () => 'Votación cancelada',
      },
    ],
  };

  const decisions: ResourceConfig = {
    endpoint: '/assembly-decisions',
    permission: 'assemblies',
    feature: 'assemblies',
    icon: 'task',
    basePath: `${base}/compromisos`,
    tabs,
    labels: { singular: 'compromiso', plural: 'Compromisos de asamblea', withArticle: 'el compromiso', create: 'Nuevo compromiso' },
    searchPlaceholder: 'Buscar por número o título',
    emptyMessage: 'Lo aprobado en las asambleas, con responsable, fecha límite y seguimiento.',
    exportName: 'compromisos-asamblea',
    // Se crean desde la asamblea (o al aprobarse una votación); no se eliminan.
    creatable: false,
    deletable: false,
    editable: (r) => !['completed', 'cancelled'].includes(r.status),
    columns: [
      { key: 'decisionNumber', header: 'Número', primary: true },
      { key: 'title', header: 'Compromiso' },
      { key: 'assembly.title', header: 'Asamblea', hideOnMobile: true },
      { key: 'responsiblePerson.fullName', header: 'Responsable', hideOnMobile: true },
      { key: 'dueDate', header: 'Fecha límite', type: 'date', sortable: true },
      { key: 'status', header: 'Estado', type: 'status', statusDomain: 'decision', sortable: true },
    ],
    filters: [
      { key: 'status', label: 'Estado', type: 'select', options: optionsOf(DECISION_STATUSES) },
      { key: 'assemblyId', label: 'Asamblea', type: 'relation', relation: ASSEMBLIES_SOURCE },
      { key: 'overdue', label: 'Plazo', type: 'boolean', options: [{ value: true, label: 'Vencidos' }] },
    ],
    form: [
      {
        title: 'Compromiso',
        fields: [
          { key: 'title', label: 'Compromiso', type: 'text', required: true, minLength: 3, maxLength: 255, full: true },
          { key: 'description', label: 'Detalle', type: 'textarea', maxLength: 5000, full: true },
          { key: 'responsiblePersonId', label: 'Responsable', type: 'relation', relation: PERSONS_SOURCE },
          { key: 'dueDate', label: 'Fecha límite', type: 'date' },
        ],
      },
    ],
    title: (r) => r.title,
    subtitle: (r) => [r.decisionNumber, r.assembly?.title].filter(Boolean).join(' · '),
    status: (r) => r.status,
    statusDomain: 'decision',
    detail: [
      {
        title: 'Compromiso',
        fields: [
          { key: 'description', header: 'Detalle' },
          { key: 'assembly', header: 'Asamblea', value: (r: any) => r.assembly?.title ?? null, link: (r: any) => (r.assembly ? [base, r.assembly.id] : null) },
          { key: 'responsiblePerson.fullName', header: 'Responsable' },
          { key: 'dueDate', header: 'Fecha límite', type: 'date' },
          { key: 'progressPct', header: 'Avance', type: 'number', suffix: ' %' },
          { key: 'completedAt', header: 'Cumplido', type: 'datetime' },
        ],
      },
    ],
    detailTables: [
      {
        title: 'Seguimiento',
        rows: (r) => r.followups,
        emptyMessage: 'Sin reportes de avance.',
        columns: [
          { key: 'createdAt', header: 'Fecha', type: 'datetime' },
          { key: 'note', header: 'Avance' },
          { key: 'progressPct', header: '%', type: 'number', suffix: ' %' },
        ],
      },
    ],
    actions: [
      {
        key: 'followup',
        label: 'Reportar avance',
        icon: 'add_task',
        scope: 'row',
        tone: 'primary',
        permission: STAFF,
        visible: (r) => ['pending', 'in_progress', 'overdue'].includes(r.status),
        formTitle: 'Reportar avance',
        submitLabel: 'Guardar',
        form: (r) => [
          {
            title: 'Avance',
            fields: [
              { key: 'note', label: 'Qué se hizo', type: 'textarea', required: true, minLength: 3, maxLength: 5000, full: true },
              { key: 'progressPct', label: 'Avance total', type: 'number', min: 0, max: 100, suffix: '%', default: r.progressPct ?? null },
            ],
          },
        ],
        request: (r, body) => ({ method: 'post', path: `/assembly-decisions/${r.id}/followups`, body }),
        successMessage: () => 'Avance registrado',
      },
      {
        key: 'status',
        label: 'Cambiar estado',
        icon: 'swap_horiz',
        scope: 'row',
        permission: STAFF,
        visible: (r) => (DECISION_TRANSITIONS[r.status] ?? []).length > 0,
        formTitle: 'Cambiar estado',
        submitLabel: 'Guardar',
        form: (r) => [
          {
            title: 'Estado',
            fields: [{ key: 'status', label: 'Nuevo estado', type: 'select', required: true, options: (DECISION_TRANSITIONS[r.status] ?? []).map((s) => ({ value: s, label: DECISION_STATUSES[s] })) }],
          },
        ],
        request: (r, body) => ({ method: 'patch', path: `/assembly-decisions/${r.id}`, body }),
        successMessage: (res) => `Estado: ${DECISION_STATUSES[res?.status] ?? 'actualizado'}`,
      },
    ],
  };

  const governingBody: ResourceConfig = {
    endpoint: '/governing-body',
    permission: 'assemblies',
    feature: 'assemblies',
    icon: 'diversity_3',
    basePath: `${base}/organos`,
    tabs,
    labels: { singular: 'cargo', plural: 'Consejo y cargos', withArticle: 'el cargo', create: 'Nuevo cargo' },
    emptyMessage: 'Administrador, consejo de administración, revisor fiscal y comité de convivencia, con su periodo.',
    exportName: 'organos-administracion',
    searchable: false,
    defaultSort: { field: 'position', direction: 'asc' },
    columns: [
      { key: 'person.fullName', header: 'Nombre', primary: true },
      { key: 'position', header: 'Cargo', labels: GOVERNING_POSITIONS, sortable: true },
      { key: 'startDate', header: 'Desde', type: 'date', sortable: true },
      { key: 'endDate', header: 'Hasta', type: 'date', hideOnMobile: true },
      { key: 'isActive', header: 'Estado', type: 'status', value: activeStatus },
    ],
    filters: [
      { key: 'position', label: 'Cargo', type: 'select', options: optionsOf(GOVERNING_POSITIONS) },
      { key: 'isActive', label: 'Estado', type: 'boolean', options: [{ value: true, label: 'Vigentes' }, { value: false, label: 'Anteriores' }], default: true },
    ],
    form: [
      {
        title: 'Cargo',
        fields: [
          { key: 'personId', label: 'Persona', type: 'relation', relation: PERSONS_SOURCE, required: true, createOnly: true },
          { key: 'position', label: 'Cargo', type: 'select', options: optionsOf(GOVERNING_POSITIONS), required: true },
          { key: 'startDate', label: 'Desde', type: 'date', required: true },
          { key: 'endDate', label: 'Hasta', type: 'date' },
          { key: 'electedInAssemblyId', label: 'Elegido en', type: 'relation', relation: ASSEMBLIES_SOURCE },
          { key: 'isActive', label: 'Vigente', type: 'boolean', default: true },
          { key: 'notes', label: 'Notas', type: 'textarea', maxLength: 2000, full: true },
        ],
      },
    ],
    title: (r) => r.person?.fullName ?? 'Cargo',
    subtitle: (r) => GOVERNING_POSITIONS[r.position] ?? null,
    status: activeStatus,
    detail: [
      {
        title: 'Cargo',
        fields: [
          { key: 'person.documentNumber', header: 'Documento' },
          { key: 'startDate', header: 'Desde', type: 'date' },
          { key: 'endDate', header: 'Hasta', type: 'date' },
          { key: 'electedInAssemblyId', header: 'Elegido en', value: (r: any) => (r.electedInAssemblyId ? 'Ver asamblea' : null), link: (r: any) => (r.electedInAssemblyId ? [base, r.electedInAssemblyId] : null) },
          { key: 'notes', header: 'Notas' },
        ],
      },
    ],
  };

  return { tabs, assemblies, votings, decisions, governingBody };
}

/** "101 (votó), 102 (sin voto)" */
export function ballotsSummary(ballots: { unit: string; canVote: boolean; voted: boolean }[] | null | undefined): string | null {
  if (!ballots?.length) return null;
  return ballots.map((b) => `${b.unit} (${b.voted ? 'votó' : b.canVote ? 'pendiente' : 'sin voto'})`).join(', ');
}
