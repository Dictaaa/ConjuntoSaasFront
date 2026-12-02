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
