import { RelationSource } from '../crud/resource.models';
import { DOCUMENT_TYPES } from './labels';

/** Fuentes de relación reutilizables en formularios y filtros de cualquier módulo. */

export const BUILDINGS_SOURCE: RelationSource = {
  endpoint: '/buildings',
  label: (b) => (b.name && b.name !== b.code ? `${b.code} · ${b.name}` : b.code),
  mode: 'select',
};

export const PERSONS_SOURCE: RelationSource = {
  endpoint: '/persons',
  label: (p) => p.fullName || p.legalName || [p.firstName, p.lastName].filter(Boolean).join(' ') || p.documentNumber,
  description: (p) => `${DOCUMENT_TYPES[p.documentType] ?? p.documentType ?? ''} ${p.documentNumber ?? ''}`.trim(),
  mode: 'search',
};

export const UNITS_SOURCE: RelationSource = {
  endpoint: '/units',
  label: (u) => u.code,
  description: (u) => u.building?.name ?? null,
  mode: 'search',
};

export const FEE_CONCEPTS_SOURCE: RelationSource = {
  endpoint: '/fee-concepts',
  label: (c) => `${c.code} · ${c.name}`,
  params: { isActive: true },
  mode: 'select',
};

export const ACCESS_POINTS_SOURCE: RelationSource = {
  endpoint: '/access-points',
  label: (p) => p.name,
  params: { isActive: true },
  mode: 'select',
};

export const PQRS_CATEGORIES_SOURCE: RelationSource = {
  endpoint: '/pqrs/categories',
  label: (c) => c.name,
  params: { isActive: true },
  mode: 'select',
};

export const COMMON_AREAS_SOURCE: RelationSource = {
  endpoint: '/common-areas',
  label: (a) => a.name,
  params: { isActive: true },
  mode: 'select',
};

export const MAINTENANCE_CATEGORIES_SOURCE: RelationSource = {
  endpoint: '/maintenance-categories',
  label: (c) => c.name,
  description: (c) => c.code,
  params: { isActive: true },
  mode: 'select',
};

export const ASSETS_SOURCE: RelationSource = {
  endpoint: '/assets',
  label: (a) => `${a.code} · ${a.name}`,
  description: (a) => a.category?.name ?? a.locationDescription ?? null,
  mode: 'search',
};

/** Solo proveedores activos: el backend no asigna órdenes a uno inactivo o bloqueado. */
export const PROVIDERS_SOURCE: RelationSource = {
  endpoint: '/providers',
  label: (p) => p.tradeName || p.legalName,
  description: (p) => p.taxId ?? null,
  params: { status: 'active' },
  mode: 'search',
};

/** Solo empleados activos. */
export const EMPLOYEES_SOURCE: RelationSource = {
  endpoint: '/employees',
  label: (e) => e.person?.fullName ?? e.employeeCode,
  description: (e) => [e.employeeCode, e.position?.name].filter(Boolean).join(' · '),
  params: { employmentStatus: 'active' },
  mode: 'search',
};

/** Viviendas del usuario (propietario u ocupante vigente): GET /me/units. */
export const MY_UNITS_SOURCE: RelationSource = {
  endpoint: '/me/units',
  label: (u) => u.code,
  description: (u) => [u.building?.name, u.isOwner ? 'Propietario' : 'Residente'].filter(Boolean).join(' · '),
  mode: 'select',
};

/** Viviendas donde el usuario es propietario (asistencia y poderes en asambleas). */
export const MY_OWNED_UNITS_SOURCE: RelationSource = { ...MY_UNITS_SOURCE, params: { role: 'owner' } };

/** Pisos de las torres (GET /floors). */
export const FLOORS_SOURCE: RelationSource = {
  endpoint: '/floors',
  label: (f) => `${f.building?.code ?? ''} · ${f.name || `Piso ${f.levelNumber}`}`.replace(/^ · /, ''),
  description: (f) => f.building?.name,
  mode: 'search',
};

/** Todos los empleados (incluye retirados): para filtros e historiales. */
export const ALL_EMPLOYEES_SOURCE: RelationSource = { ...EMPLOYEES_SOURCE, params: {} };

export const JOB_POSITIONS_SOURCE: RelationSource = {
  endpoint: '/job-positions',
  label: (j) => j.name,
  description: (j) => j.code,
  params: { isActive: true },
  mode: 'select',
};

/** Turnos de trabajo (plantillas: código y horario). */
export const WORK_SHIFTS_SOURCE: RelationSource = {
  endpoint: '/work-shifts',
  label: (s) => `${s.code} · ${s.name}`,
  description: (s) => `${String(s.startTime).slice(0, 5)} – ${String(s.endTime).slice(0, 5)}`,
  params: { isActive: true },
  mode: 'select',
};

export const ASSEMBLIES_SOURCE: RelationSource = {
  endpoint: '/assemblies',
  label: (a) => `${a.assemblyNumber} · ${a.title}`,
  mode: 'select',
};

/** Roles que el conjunto puede asignar (los del sistema y los propios). */
export const ROLES_SOURCE: RelationSource = {
  endpoint: '/roles',
  label: (r) => r.name,
  description: (r) => (r.isSystem ? 'Rol del sistema' : 'Rol del conjunto'),
  params: { isActive: true },
  mode: 'select',
};

export const EXPENSE_CATEGORIES_SOURCE: RelationSource = {
  endpoint: '/expense-categories',
  label: (c) => c.name,
  description: (c) => c.code,
  params: { isActive: true },
  mode: 'select',
};

/** Cuentas bancarias y cajas activas del conjunto. */
export const BANK_ACCOUNTS_SOURCE: RelationSource = {
  endpoint: '/bank-accounts',
  label: (b) => [b.bankName, b.accountNumber].filter(Boolean).join(' · '),
  params: { isActive: true },
  mode: 'select',
};

export const DOCUMENT_CATEGORIES_SOURCE: RelationSource = {
  endpoint: '/document-categories',
  label: (c) => c.name,
  params: { isActive: true },
  mode: 'select',
};
