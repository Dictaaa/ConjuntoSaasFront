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

// ---------- Finanzas ----------

export const INVOICE_TYPES: Record<string, string> = {
  administration: 'Administración',
  extraordinary: 'Cuota extraordinaria',
  service: 'Servicio',
  fine: 'Multa',
  interest: 'Intereses de mora',
  agreement: 'Acuerdo de pago',
  credit_note: 'Nota crédito',
  other: 'Otro',
};

export const INVOICE_STATUSES: Record<string, string> = {
  draft: 'Borrador',
  issued: 'Emitida',
  partially_paid: 'Abonada',
  paid: 'Pagada',
  overdue: 'Vencida',
  void: 'Anulada',
  written_off: 'Castigada',
  in_agreement: 'En acuerdo de pago',
};

export const PAYMENT_METHODS: Record<string, string> = {
  bank_transfer: 'Transferencia',
  bank_deposit: 'Consignación',
  cash: 'Efectivo',
  pse: 'PSE',
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  debit_card: 'Tarjeta débito',
  credit_card: 'Tarjeta crédito',
  check: 'Cheque',
  online_gateway: 'Pasarela en línea',
  credit_balance: 'Saldo a favor',
  other: 'Otro',
};

export const PAYMENT_STATUSES: Record<string, string> = {
  pending: 'Por confirmar',
  confirmed: 'Confirmado',
  rejected: 'Rechazado',
  reversed: 'Reversado',
};

export const FEE_CONCEPT_TYPES: Record<string, string> = {
  ordinary_admin: 'Administración ordinaria',
  extraordinary: 'Cuota extraordinaria',
  parking: 'Parqueadero',
  common_area: 'Zona común',
  reservation: 'Reserva',
  fine: 'Multa',
  late_interest: 'Interés de mora',
  payment_agreement: 'Acuerdo de pago',
  utilities: 'Servicios públicos',
  damage: 'Daños',
  moving_fee: 'Trasteo',
  discount: 'Descuento',
  adjustment: 'Ajuste',
  other: 'Otro',
};

export const CALCULATION_METHODS: Record<string, string> = {
  fixed: 'Valor fijo',
  by_coefficient: 'Por coeficiente de copropiedad',
  by_area: 'Por área privada (m²)',
  by_unit_kind: 'Por tipo de inmueble',
  manual: 'Manual',
};

export const MONTHS: Record<string, string> = {
  1: 'Enero', 2: 'Febrero', 3: 'Marzo', 4: 'Abril', 5: 'Mayo', 6: 'Junio',
  7: 'Julio', 8: 'Agosto', 9: 'Septiembre', 10: 'Octubre', 11: 'Noviembre', 12: 'Diciembre',
};
