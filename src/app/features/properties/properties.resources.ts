import { ACTIVE_FILTER, ResourceConfig, ResourceTab, optionsOf } from '../../shared/crud/resource.models';
import { BUILDINGS_SOURCE, FLOORS_SOURCE } from '../../shared/catalogs/relations';
import { BUILDING_TYPES, OCCUPANCY_STATUSES, UNIT_KINDS, activeStatus } from '../../shared/catalogs/labels';
import { UnitOwnersPanelComponent } from './components/unit-owners-panel/unit-owners-panel.component';
import { UnitStatementPanelComponent } from '../finance/components/unit-statement-panel/unit-statement-panel.component';

const BASE = '/admin/propiedades';

export const PROPERTIES_TABS: ResourceTab[] = [
  { label: 'Inmuebles', link: BASE, permission: 'units.view', exact: true },
  { label: 'Torres y bloques', link: `${BASE}/torres`, permission: 'buildings.view' },
  { label: 'Pisos', link: `${BASE}/pisos`, permission: 'buildings.view' },
  { label: 'Mapa', link: `${BASE}/mapa`, permission: 'map.view', feature: 'map_builder' },
];

/** Inmuebles (backend: /units · units.service.js · units.validator.js). */
export const UNITS_RESOURCE: ResourceConfig = {
  endpoint: '/units',
  permission: 'units',
  icon: 'apartment',
  basePath: BASE,
  tabs: PROPERTIES_TABS,
  labels: { singular: 'inmueble', plural: 'Inmuebles', withArticle: 'el inmueble', create: 'Nuevo inmueble' },
  searchPlaceholder: 'Buscar por código, número o matrícula',
  emptyMessage: 'Registra los apartamentos, casas y locales del conjunto para empezar a facturar y gestionar residentes.',
  exportName: 'inmuebles',
  defaultSort: { field: 'code', direction: 'asc' },

  columns: [
    { key: 'code', header: 'Código', sortable: true, primary: true },
    { key: 'building.name', header: 'Torre / bloque' },
    { key: 'kind', header: 'Tipo', labels: UNIT_KINDS, hideOnMobile: true },
    { key: 'occupancyStatus', header: 'Ocupación', type: 'status', sortable: true },
    { key: 'coefficient', header: 'Coeficiente', type: 'number', suffix: ' %', sortable: true },
    { key: 'status', header: 'Estado', type: 'status', value: activeStatus, hideOnMobile: true },
  ],
  filters: [
    { key: 'buildingId', label: 'Torre', type: 'relation', relation: BUILDINGS_SOURCE },
    { key: 'kind', label: 'Tipo', type: 'select', options: optionsOf(UNIT_KINDS) },
    { key: 'occupancyStatus', label: 'Ocupación', type: 'select', options: optionsOf(OCCUPANCY_STATUSES) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Identificación',
      fields: [
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 40, placeholder: 'Ej. T1-502', hint: 'Identificador único del inmueble en el conjunto' },
        { key: 'number', label: 'Número', type: 'text', maxLength: 20, placeholder: 'Ej. 502' },
        { key: 'buildingId', label: 'Torre / bloque', type: 'relation', relation: BUILDINGS_SOURCE },
        { key: 'floorId', label: 'Piso', type: 'relation', relation: FLOORS_SOURCE, hint: 'Del listado de pisos de la torre (pestaña Pisos)' },
        { key: 'kind', label: 'Tipo de inmueble', type: 'select', options: optionsOf(UNIT_KINDS), default: 'apartment' },
        { key: 'occupancyStatus', label: 'Ocupación', help: 'Cómo está el inmueble hoy: habitado por su dueño, arrendado, desocupado, en venta… Ayuda a saber a quién contactar y a filtrar los listados.', type: 'select', options: optionsOf(OCCUPANCY_STATUSES) },
      ],
    },
    {
      title: 'Copropiedad',
      description: 'El coeficiente define la participación en expensas y votaciones (Ley 675 de 2001).',
      fields: [
        { key: 'coefficient', label: 'Coeficiente de copropiedad', help: 'Es el porcentaje que le corresponde a este inmueble sobre todo el conjunto, según la escritura o el reglamento de propiedad horizontal (Ley 675 de 2001). Sirve para repartir la cuota de administración cuando se cobra por coeficiente y para contar los votos en la asamblea. La suma de todos los inmuebles debe dar 100 %.', type: 'decimal', min: 0, max: 100, suffix: '%', default: 0 },
        { key: 'expenseCoefficient', label: 'Módulo de contribución', help: 'Algunos reglamentos fijan un porcentaje distinto solo para repartir los gastos (por ejemplo, locales que no usan el ascensor pagan menos). Si tu reglamento no lo menciona, déjalo vacío: se usa el coeficiente de copropiedad.', type: 'decimal', min: 0, max: 100, suffix: '%', hint: 'Solo si es distinto al coeficiente' },
        { key: 'realEstateRegistration', label: 'Matrícula inmobiliaria', help: 'Número con el que el inmueble está registrado en la Oficina de Registro de Instrumentos Públicos. Aparece en el certificado de tradición y libertad, por ejemplo 50C-1234567.', type: 'text', maxLength: 50 },
        { key: 'cadastralNumber', label: 'Cédula catastral', help: 'Código del inmueble en el catastro de la ciudad. Aparece en el recibo del impuesto predial.', type: 'text', maxLength: 50 },
        { key: 'deliveryDate', label: 'Fecha de entrega', type: 'date' },
      ],
    },
    {
      title: 'Características',
      fields: [
        { key: 'builtAreaM2', label: 'Área construida', type: 'decimal', min: 0, max: 100000, suffix: 'm²' },
        { key: 'privateAreaM2', label: 'Área privada', type: 'decimal', min: 0, max: 100000, suffix: 'm²' },
        { key: 'terraceAreaM2', label: 'Área de terraza', type: 'decimal', min: 0, max: 100000, suffix: 'm²' },
        { key: 'bedrooms', label: 'Habitaciones', type: 'number', min: 0, max: 50 },
        { key: 'bathrooms', label: 'Baños', type: 'number', min: 0, max: 50 },
        { key: 'stratum', label: 'Estrato', help: 'Estrato socioeconómico (1 a 6) que aparece en los recibos de servicios públicos. Es informativo.', type: 'select', options: [1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: `Estrato ${n}` })) },
      ],
    },
    {
      title: 'Estado',
      fields: [
        { key: 'isActive', label: 'Inmueble activo (se factura y aparece en los listados)', type: 'boolean', default: true },
        { key: 'notes', label: 'Notas internas', type: 'textarea', maxLength: 2000 },
      ],
    },
  ],

  title: (u) => u.code,
  subtitle: (u) => [UNIT_KINDS[u.kind], u.building?.name].filter(Boolean).join(' · ') || null,
  status: (u) => u.occupancyStatus,
  detail: [
    {
      title: 'Identificación',
      fields: [
        { key: 'number', header: 'Número' },
        { key: 'building.name', header: 'Torre / bloque' },
        { key: 'kind', header: 'Tipo', labels: UNIT_KINDS },
        { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
      ],
    },
    {
      title: 'Copropiedad',
      fields: [
        { key: 'coefficient', header: 'Coeficiente', type: 'number', suffix: ' %' },
        { key: 'expenseCoefficient', header: 'Módulo de contribución', type: 'number', suffix: ' %' },
        { key: 'realEstateRegistration', header: 'Matrícula inmobiliaria' },
        { key: 'cadastralNumber', header: 'Cédula catastral' },
        { key: 'deliveryDate', header: 'Fecha de entrega', type: 'date' },
      ],
    },
    {
      title: 'Características',
      fields: [
        { key: 'builtAreaM2', header: 'Área construida', type: 'number', suffix: ' m²' },
        { key: 'privateAreaM2', header: 'Área privada', type: 'number', suffix: ' m²' },
        { key: 'terraceAreaM2', header: 'Área de terraza', type: 'number', suffix: ' m²' },
        { key: 'bedrooms', header: 'Habitaciones', type: 'number' },
        { key: 'bathrooms', header: 'Baños', type: 'number' },
        { key: 'stratum', header: 'Estrato' },
        { key: 'notes', header: 'Notas' },
      ],
    },
  ],
  detailPanels: [UnitOwnersPanelComponent, { component: UnitStatementPanelComponent, permission: 'invoices.view' }],
};

/** Torres, bloques, sectores (backend: /buildings · buildings.routes.js). */
export const BUILDINGS_RESOURCE: ResourceConfig = {
  endpoint: '/buildings',
  permission: 'buildings',
  icon: 'domain',
  basePath: `${BASE}/torres`,
  tabs: PROPERTIES_TABS,
  labels: { singular: 'torre o bloque', plural: 'Torres y bloques', withArticle: 'la torre', create: 'Nueva torre o bloque' },
  searchPlaceholder: 'Buscar por código o nombre',
  emptyMessage: 'Crea las torres, bloques o sectores para agrupar los inmuebles.',
  exportName: 'torres-y-bloques',

  columns: [
    { key: 'code', header: 'Código', sortable: true, primary: true },
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'buildingType', header: 'Tipo', labels: BUILDING_TYPES },
    { key: 'floorsCount', header: 'Pisos', type: 'number', hideOnMobile: true },
    { key: 'hasElevator', header: 'Ascensor', type: 'boolean', hideOnMobile: true },
    { key: 'status', header: 'Estado', type: 'status', value: activeStatus },
  ],
  filters: [
    { key: 'buildingType', label: 'Tipo', type: 'select', options: optionsOf(BUILDING_TYPES) },
    ACTIVE_FILTER,
  ],

  form: [
    {
      title: 'Datos generales',
      fields: [
        { key: 'buildingType', label: 'Tipo', type: 'select', options: optionsOf(BUILDING_TYPES), default: 'tower' },
        { key: 'code', label: 'Código', type: 'text', required: true, maxLength: 30, placeholder: 'Ej. T1' },
        { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 150, placeholder: 'Ej. Torre 1' },
        { key: 'parentId', label: 'Pertenece a', help: 'Úsalo si el conjunto se divide en etapas o sectores: crea primero el sector y luego elige aquí a cuál pertenece esta torre. Si no, déjalo vacío.', type: 'relation', relation: BUILDINGS_SOURCE, hint: 'Para torres dentro de un sector o etapa' },
        { key: 'sortOrder', label: 'Orden en los listados', type: 'number', default: 0 },
      ],
    },
    {
      title: 'Características',
      fields: [
        { key: 'floorsCount', label: 'Número de pisos', type: 'number', min: 0, max: 200 },
        { key: 'basementsCount', label: 'Sótanos', type: 'number', min: 0, max: 20, default: 0 },
        { key: 'hasElevator', label: 'Tiene ascensor', type: 'boolean', default: false },
        { key: 'elevatorsCount', label: 'Número de ascensores', type: 'number', min: 1, max: 50, default: 1, visibleWhen: (v) => !!v['hasElevator'], requiredWhen: (v) => !!v['hasElevator'] },
        { key: 'description', label: 'Descripción', type: 'textarea', maxLength: 2000 },
        { key: 'isActive', label: 'Activa', type: 'boolean', default: true },
      ],
    },
  ],

  title: (b) => b.name || b.code,
  subtitle: (b) => [BUILDING_TYPES[b.buildingType], b.code].filter(Boolean).join(' · '),
};

export const FLOORS_RESOURCE: ResourceConfig = {
  endpoint: '/floors',
  permission: 'buildings',
  labels: { singular: 'piso', plural: 'Pisos', withArticle: 'el piso', create: 'Nuevo piso' },
  icon: 'layers',
  basePath: `${BASE}/pisos`,
  tabs: PROPERTIES_TABS,
  searchPlaceholder: 'Buscar por nombre',
  emptyMessage: 'Registra los pisos de cada torre para ubicar los inmuebles y enviar comunicados por piso.',
  columns: [
    { key: 'building.name', header: 'Torre', primary: true },
    { key: 'levelNumber', header: 'Nivel', type: 'number', sortable: true },
    { key: 'name', header: 'Nombre' },
  ],
  filters: [{ key: 'buildingId', label: 'Torre', type: 'relation', relation: BUILDINGS_SOURCE }],
  form: [
    {
      title: 'Piso',
      fields: [
        { key: 'buildingId', label: 'Torre / bloque', type: 'relation', relation: BUILDINGS_SOURCE, required: true, createOnly: true },
        { key: 'levelNumber', label: 'Nivel', help: 'Número del piso, para ordenarlos de abajo hacia arriba. Usa números negativos para los sótanos (-1, -2).', type: 'number', required: true, min: -20, max: 200, hint: 'Negativo para sótanos' },
        { key: 'name', label: 'Nombre', type: 'text', maxLength: 60, placeholder: 'Ej. Piso 5, Mezanine' },
        { key: 'sortOrder', label: 'Orden', type: 'number', min: 0, max: 1000 },
      ],
    },
  ],
  title: (r) => r.name || `Piso ${r.levelNumber}`,
  subtitle: (r) => r.building?.name,
  detail: [
    {
      title: 'Piso',
      fields: [
        { key: 'building.name', header: 'Torre' },
        { key: 'levelNumber', header: 'Nivel', type: 'number' },
        { key: 'sortOrder', header: 'Orden', type: 'number' },
      ],
    },
  ],
};
