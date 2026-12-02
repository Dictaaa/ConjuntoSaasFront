/**
 * Etiquetas en español de los ENUM del backend (models/generated). Se usan en columnas (labels),
 * selects (optionsOf) y detalles. Si el backend agrega un valor, aquí se agrega su texto.
 */

export const DOCUMENT_TYPES: Record<string, string> = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  NIT: 'NIT',
  PA: 'Pasaporte',
  TI: 'Tarjeta de identidad',
  RC: 'Registro civil',
  PEP: 'Permiso especial de permanencia',
  PPT: 'Permiso por protección temporal',
  NUIP: 'NUIP',
  OTHER: 'Otro',
};

export const PERSON_KINDS: Record<string, string> = {
  natural: 'Persona natural',
  legal: 'Persona jurídica',
};

export const UNIT_KINDS: Record<string, string> = {
  apartment: 'Apartamento',
  house: 'Casa',
  commercial_space: 'Local comercial',
  office: 'Oficina',
  penthouse: 'Penthouse',
  studio: 'Apartaestudio',
  other: 'Otro',
};

export const OCCUPANCY_STATUSES: Record<string, string> = {
  owner_occupied: 'Habitado por propietario',
  rented: 'Arrendado',
  vacant: 'Desocupado',
  for_sale: 'En venta',
  for_rent: 'En arriendo',
  under_renovation: 'En remodelación',
  unavailable: 'No disponible',
};

export const BUILDING_TYPES: Record<string, string> = {
  tower: 'Torre',
  block: 'Bloque',
  building: 'Edificio',
  sector: 'Sector',
  house_cluster: 'Manzana de casas',
  commercial_center: 'Centro comercial',
  parking_building: 'Edificio de parqueaderos',
  other: 'Otro',
};

export const RESIDENT_TYPES: Record<string, string> = {
  owner: 'Propietario',
  tenant: 'Arrendatario',
  family_member: 'Familiar',
  authorized_occupant: 'Ocupante autorizado',
  domestic_worker: 'Empleado doméstico',
  other: 'Otro',
};

/** Activo/inactivo como estado traducido (para columnas type 'status'). */
export const activeStatus = (row: { isActive?: boolean | null }) => (row.isActive === false ? 'inactive' : 'active');
