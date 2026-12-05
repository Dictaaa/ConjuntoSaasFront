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
  /** Hora del día HH:MM (ej. inicio de un turno). */
  | 'time'
  /** Fecha y hora (hora local del navegador; se envía en ISO-8601 UTC). */
  | 'datetime'
  | 'select' | 'relation'
  | 'boolean'
  /** Lista repetible de sub-campos (ej. ítems de una factura). Valor: arreglo de objetos. */
  | 'array'
  /** Archivo: se sube al elegirlo (POST /files) y el campo guarda su id. */
  | 'file';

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
  /** Funcionalidad del plan que exige (ej. 'whatsapp'): sin ella el campo no se muestra ni se envía. */
  feature?: FeatureKey;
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
  /** Explicación del campo en un ícono (i) junto a la etiqueta: qué es y para qué sirve (para campos poco conocidos). */
  help?: string;
  /** Unidad que se muestra junto al campo (m², %, $). */
  suffix?: string;
  /** Ocupa toda la fila. */
  full?: boolean;
  /** Mensajes propios por error: { pattern: 'Solo números' }. */
  messages?: Record<string, string>;
  /** Solo se muestra (y envía) si el usuario tiene este permiso (ej. autoConfirm → payments.confirm). */
  permission?: string;

  // type 'file'
  /** Tipos aceptados por el selector (atributo accept), ej. '.pdf,image/*'. */
  accept?: string;
  /** Tamaño máximo en MB (se valida antes de subir; el backend también lo limita). */
  maxSizeMb?: number;

  // type 'array'
  itemFields?: FieldDef[];
  minItems?: number;
  maxItems?: number;
  /** Texto del botón para agregar una fila. */
  addLabel?: string;
  /** Resumen bajo la lista (ej. total de la factura). */
  summary?: (items: FormValues[]) => string;
}

export interface FormSection {
  title: string;
  description?: string;
  fields: FieldDef[];
}

export interface FilterDef {
  key: string;
  label: string;
  /** 'date': selector de fecha (ej. desde/hasta en un historial). */
  type: 'select' | 'boolean' | 'relation' | 'date';
  options?: FieldOption[];
  relation?: RelationSource;
  /** Valor inicial del filtro. */
  default?: FilterValue;
  /** Solo se muestra con este permiso (ej. "Asignadas a mí" para el personal). */
  permission?: string | string[];
}

export interface DetailSection<T = any> {
  title: string;
  fields: TableColumn<T>[];
}

/** Tabla de registros hijos en el detalle (ítems de factura, imputaciones de un pago). */
export interface DetailTable<T = any> {
  title: string;
  rows: (row: T) => any[] | null | undefined;
  columns: TableColumn<any>[];
  emptyMessage?: string;
  /** Fila resumen al pie (ej. totales). */
  footer?: (row: T) => { label: string; value: string }[];
}

/** Petición HTTP que dispara una acción. */
export interface ActionRequest {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  body?: unknown;
}

/** Resultado para mostrar en un modal tras una acción (resúmenes de procesos masivos). */
export interface ActionResult {
  title: string;
  lines: string[];
  /** Advertencias o detalles (se listan aparte). */
  warnings?: string[];
  /** Tabla simple de resultados (ej. valor por inmueble en la vista previa de una tarifa). */
  items?: { label: string; value: string }[];
}

/**
 * Acción declarativa sobre un registro ('row', en el detalle) o sobre el recurso ('list', en el listado):
 * emitir/anular factura, confirmar/reversar pago, facturación masiva… Puede pedir confirmación
 * o un formulario corto (motivo, periodo) antes de llamar al backend.
 */
/** Contexto del usuario para reglas de acciones (ej. "Asignarme", "Calificar" solo el solicitante). */
export interface ActionContext {
  userId: string | null;
  can: (permission: string | string[]) => boolean;
}

export interface ResourceAction<T = any> {
  key: string;
  label: string;
  icon?: string;
  scope: 'row' | 'list';
  permission: string | string[];
  /** Acción de fila que también se muestra en cada fila del listado (ej. "Registrar salida"). */
  inList?: boolean;
  /** Solo para algunas filas (ej. "Emitir" solo en borrador). ctx: usuario actual y sus permisos. */
  visible?: (row: T, ctx?: ActionContext) => boolean;
  tone?: 'primary' | 'danger' | 'default';
  /** Pregunta antes de ejecutar (si no hay formulario). */
  confirm?: (row: T) => { title: string; message?: string; confirmLabel?: string };
  /** Formulario en un modal (ej. motivo de anulación). Puede depender del registro (ej. estados permitidos). */
  form?: FormSection[] | ((row: T) => FormSection[]);
  /** Valores iniciales del formulario (ej. editar una categoría desde el listado). Por defecto, los `default`. */
  initial?: (row: T) => Record<string, unknown>;
  /** Título del modal del formulario. */
  formTitle?: string;
  submitLabel?: string;
  /** Escribe en el backend (se oculta en modo solo lectura). Por defecto sí. */
  writes?: boolean;
  /** Petición al backend. Obligatoria salvo en acciones de enlace (`link`). */
  request?: (row: T, body: Record<string, unknown>, ctx?: ActionContext) => ActionRequest;
  /** Acción que solo navega (ej. "Ver acta"): se dibuja como enlace y no escribe. */
  link?: (row: T) => string | unknown[];
  /** Query params del enlace (ej. { companyId } para prellenar el formulario de creación al que lleva). */
  linkParams?: (row: T) => Record<string, string>;
  successMessage?: (result: any, row: T) => string;
  /** Si se define, muestra el resultado en un modal en lugar de solo un aviso. */
  result?: (result: any, row: T) => ActionResult;
}

export interface DetailPanelDef {
  component: Type<unknown>;
  /** Solo se muestra con este permiso (con varios basta uno). */
  permission?: string | string[];
}

/** Panel propio del detalle (relaciones, acciones especiales). Recibe la fila y puede pedir recargarla. */
export interface DetailPanelInputs<T = any> {
  row: T;
  resource: ResourceConfig<T>;
  reload: () => void;
}

/**
 * Panel sobre el listado (ej. resumen de cuentas por pagar). Recibe el recurso y las filas visibles: cambian al recargar
 * el listado, así el panel sabe cuándo actualizarse.
 */
export interface ListPanelInputs<T = any> {
  resource: ResourceConfig<T>;
  rows: T[];
}

export interface ResourceTab {
  label: string;
  link: string;
  permission?: string | string[];
  /** Funcionalidad del plan que exige (ej. 'payroll'): sin ella la pestaña no aparece. */
  feature?: FeatureKey;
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
  /** Permisos distintos al patrón <permission>.<acción> (ej. tasas de usura: escritura solo plataforma). */
  permissions?: Partial<Record<CrudAction, string | string[]>>;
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
  /** false = el endpoint no admite búsqueda (se oculta el buscador). */
  searchable?: boolean;
  emptyMessage?: string;
  /** Nombre del CSV exportado (sin extensión). */
  exportName?: string;
  /** Link de cada fila. Por defecto el detalle; null = filas sin link (reportes). */
  rowLink?: ((row: T) => string | unknown[]) | null;
  /** Paneles sobre la tabla del listado: reciben ListPanelInputs. */
  listPanels?: (Type<unknown> | DetailPanelDef)[];
  /** Acciones del recurso (scope 'list') y de cada registro (scope 'row'). */
  actions?: ResourceAction<T>[];

  // Formulario
  /** Formulario de creación (y de edición si no hay editForm). Vacío = no se puede crear. */
  form: FormSection[];
  /** Formulario de edición cuando el backend acepta otros campos al editar (ej. factura: solo vencimiento y notas). */
  editForm?: FormSection[];
  /** Valores del formulario de edición a partir del registro (lo inverso de toPayload; ej. destinatarios de un comunicado). */
  toForm?: (row: T) => Record<string, unknown>;
  /** Ajusta el cuerpo antes de enviarlo (ej. anidar los datos del visitante en `visitor`). */
  toPayload?: (body: Record<string, unknown>, mode: 'create' | 'edit') => Record<string, unknown>;
  /** false = no se crea desde el front (ej. pagos solo por recibo, reportes). */
  creatable?: boolean;
  /** Se puede editar este registro (ej. facturas solo en borrador). false = nunca. */
  editable?: boolean | ((row: T) => boolean);

  // Detalle
  /** Adapta la respuesta de GET endpoint/:id cuando no es el registro plano (ej. { period, entries, totals }). */
  fromDetail?: (res: any) => T;
  /** Título del registro (detalle, confirmaciones, migas). */
  title: (row: T) => string;
  subtitle?: (row: T) => string | null | undefined;
  /** Estado que se muestra junto al título. */
  status?: (row: T) => string | null | undefined;
  /** Dominio del estado del encabezado (ver status-catalog), ej. 'pqrs' para "Nueva" en femenino. */
  statusDomain?: string;
  detail?: DetailSection<T>[];
  /** Tablas de registros hijos en el detalle. */
  detailTables?: DetailTable<T>[];
  /** Componentes extra del detalle: reciben DetailPanelInputs como inputs. */
  detailPanels?: (Type<unknown> | DetailPanelDef)[];
  /** Permitir eliminar (por defecto sí, si tiene el permiso). Puede depender del registro. */
  deletable?: boolean | ((row: T) => boolean);
}

export type CrudAction = 'view' | 'create' | 'update' | 'delete';

/** Permiso de una acción CRUD (con varios basta uno). */
export const permissionOf = (r: ResourceConfig, action: CrudAction): string | string[] => r.permissions?.[action] ?? `${r.permission}.${action}`;

/** Evalúa una bandera que puede ser booleana o depender del registro. */
export const flag = <T>(v: boolean | ((row: T) => boolean) | undefined, row: T | null, fallback = true): boolean =>
  v === undefined ? fallback : typeof v === 'function' ? (row ? v(row) : true) : v;

/** Convierte un diccionario de etiquetas en opciones de select: { CC: 'Cédula' } → [{ value: 'CC', label: 'Cédula' }]. */
export const optionsOf = (labels: Record<string, string>): FieldOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const ACTIVE_FILTER: FilterDef = {
  key: 'isActive',
  label: 'Estado',
  type: 'boolean',
  options: [{ value: true, label: 'Activos' }, { value: false, label: 'Inactivos' }],
};
