import { Type } from '@angular/core';
import { FeatureKey } from '../models/plan-feature';
import { FilterValue, SortState } from '../models/pagination';
import { TableColumn } from '../ui/data-table/table.models';

/**
 * Motor CRUD dinámico: cada módulo describe su recurso con un ResourceConfig y obtiene
 * listado (búsqueda, filtros, orden, paginación, exportación), formulario de creación/edición,
 * detalle y eliminación, con permisos y plan aplicados. Refleja el crudRouter del backend:
 *   GET / · GET /:id · POST / · PATCH /:id · DELETE /:id   con permisos <permission>.view|create|update|delete
 */

export interface FieldOption {
  value: string | number | boolean;
  label: string;
}

/** Opciones que vienen de otro recurso del backend (torres, personas…). */
export interface RelationSource {
  endpoint: string;
  /** Texto de cada opción. */
  label: (row: any) => string;
  /** Texto secundario en el buscador (documento, código…). */
  description?: (row: any) => string | null | undefined;
  /** Filtros fijos al consultar (ej. { isActive: true }). */
  params?: Record<string, FilterValue>;
  /**
   * 'select': carga hasta 100 opciones una vez (catálogos cortos: torres, categorías).
   * 'search': busca mientras se escribe (listas largas: personas, inmuebles).
   */
  mode?: 'select' | 'search';
}

export type FieldType =
  | 'text' | 'email' | 'tel' | 'textarea'
  | 'number' | 'decimal'
  | 'date'
  | 'select' | 'relation'
  | 'boolean';

/** Valores actuales del formulario, para reglas que dependen de otros campos. */
export type FormValues = Record<string, any>;

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Obligatorio según otros valores (ej. razón social solo para persona jurídica). */
  requiredWhen?: (v: FormValues) => boolean;
  /** Visible según otros valores. Un campo oculto no se valida ni se envía. */
  visibleWhen?: (v: FormValues) => boolean;
  /** Solo al crear (no se puede cambiar después). */
  createOnly?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  pattern?: RegExp;
  options?: FieldOption[];
  relation?: RelationSource;
  /** Valor inicial al crear. */
  default?: unknown;
  placeholder?: string;
  hint?: string;
  /** Unidad que se muestra junto al campo (m², %, $). */
  suffix?: string;
  /** Ocupa toda la fila. */
  full?: boolean;
  /** Mensajes propios por error: { pattern: 'Solo números' }. */
  messages?: Record<string, string>;
}

export interface FormSection {
  title: string;
  description?: string;
  fields: FieldDef[];
}

export interface FilterDef {
  key: string;
  label: string;
  type: 'select' | 'boolean' | 'relation';
  options?: FieldOption[];
  relation?: RelationSource;
  /** Valor inicial del filtro. */
  default?: FilterValue;
}

export interface DetailSection<T = any> {
  title: string;
  fields: TableColumn<T>[];
}

/** Panel propio del detalle (relaciones, acciones especiales). Recibe la fila y puede pedir recargarla. */
export interface DetailPanelInputs<T = any> {
  row: T;
  resource: ResourceConfig<T>;
  reload: () => void;
}

export interface ResourceTab {
  label: string;
  link: string;
  permission?: string | string[];
  /** Activa solo con la ruta exacta (para la pestaña de la ruta base). */
  exact?: boolean;
}

export interface ResourceLabels {
  /** "inmueble" */
  singular: string;
  /** "Inmuebles" */
  plural: string;
  /** "el inmueble" / "la torre": para confirmaciones y mensajes. */
  withArticle: string;
  /** "Nuevo inmueble" / "Nueva torre" */
  create: string;
}

export interface ResourceConfig<T = any> {
  /** Endpoint del backend sin el prefijo /api/v1: '/units'. */
  endpoint: string;
  /** Módulo de permisos: 'units' → units.view, units.create, units.update, units.delete. */
  permission: string;
  /** Funcionalidad del plan requerida (si aplica). */
  feature?: FeatureKey;
  labels: ResourceLabels;
  icon: string;
  /** Ruta base en el front: '/admin/propiedades'. */
  basePath: string;
  /** Pestañas para moverse entre recursos de un mismo módulo. */
  tabs?: ResourceTab[];

  // Listado
  columns: TableColumn<T>[];
  filters?: FilterDef[];
  defaultSort?: SortState;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /** Nombre del CSV exportado (sin extensión). */
  exportName?: string;

  // Formulario
  form: FormSection[];

  // Detalle
  /** Título del registro (detalle, confirmaciones, migas). */
  title: (row: T) => string;
  subtitle?: (row: T) => string | null | undefined;
  /** Estado que se muestra junto al título. */
  status?: (row: T) => string | null | undefined;
  detail?: DetailSection<T>[];
  /** Componentes extra del detalle: reciben DetailPanelInputs como inputs. */
  detailPanels?: Type<unknown>[];
  /** Permitir eliminar (por defecto sí, si tiene el permiso). */
  deletable?: boolean;
}

export const permissionOf = (r: ResourceConfig, action: 'view' | 'create' | 'update' | 'delete') => `${r.permission}.${action}`;

/** Convierte un diccionario de etiquetas en opciones de select: { CC: 'Cédula' } → [{ value: 'CC', label: 'Cédula' }]. */
export const optionsOf = (labels: Record<string, string>): FieldOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const ACTIVE_FILTER: FilterDef = {
  key: 'isActive',
  label: 'Estado',
  type: 'boolean',
  options: [{ value: true, label: 'Activos' }, { value: false, label: 'Inactivos' }],
};
