import { FieldDef, FilterDef, FormSection, RelationSource, ResourceAction, ResourceConfig } from './resource.models';

/** Reemplazos de relación por clave de campo: { unitId: MY_UNITS_SOURCE }. */
export type RelationSwaps = Record<string, RelationSource>;

const swapField = (f: FieldDef, swaps: RelationSwaps): FieldDef => ({
  ...f,
  ...(f.type === 'relation' && swaps[f.key] ? { relation: swaps[f.key] } : {}),
  ...(f.itemFields ? { itemFields: f.itemFields.map((i) => swapField(i, swaps)) } : {}),
});

/** Formulario con las relaciones reemplazadas (por clave de campo). */
export const swapSections = (sections: FormSection[], swaps: RelationSwaps): FormSection[] =>
  sections.map((s) => ({ ...s, fields: s.fields.map((f) => swapField(f, swaps)) }));

const swapFilter = (f: FilterDef, swaps: RelationSwaps): FilterDef => (f.type === 'relation' && swaps[f.key] ? { ...f, relation: swaps[f.key] } : f);

const swapAction = (a: ResourceAction, swaps: RelationSwaps): ResourceAction => {
  const form = a.form;
  if (!form) return a;
  return { ...a, form: typeof form === 'function' ? (row: any) => swapSections(form(row), swaps) : swapSections(form, swaps) };
};

/**
 * Versión del portal de un recurso de la administración: otra ruta base, sin pestañas y con los selectores que el residente
 * sí puede consultar (ej. sus viviendas en lugar de todos los inmuebles). El backend ya restringe lo que ve y lo que puede hacer;
 * los permisos ocultan los campos y acciones del personal.
 */
export function residentVariant(r: ResourceConfig, opts: { basePath: string; swaps: RelationSwaps; labels?: Partial<ResourceConfig['labels']>; dropFilters?: string[] }): ResourceConfig {
  const drop = new Set(opts.dropFilters ?? []);
  return {
    ...r,
    basePath: opts.basePath,
    tabs: [],
    labels: { ...r.labels, ...opts.labels },
    form: swapSections(r.form, opts.swaps),
    ...(r.editForm ? { editForm: swapSections(r.editForm, opts.swaps) } : {}),
    ...(r.filters ? { filters: r.filters.filter((f) => !drop.has(f.key)).map((f) => swapFilter(f, opts.swaps)) } : {}),
    ...(r.actions ? { actions: r.actions.map((a) => swapAction(a, opts.swaps)) } : {}),
  };
}
