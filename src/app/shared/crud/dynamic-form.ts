import { DestroyRef } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { FieldDef, FormSection, FormValues } from './resource.models';

export type FormMode = 'create' | 'edit';

const NUMERIC = new Set(['number', 'decimal']);

export const allFields = (sections: FormSection[]): FieldDef[] => sections.flatMap((s) => s.fields);

function validatorsFor(f: FieldDef, required: boolean): ValidatorFn[] {
  const v: ValidatorFn[] = [];
  // Un sí/no siempre tiene valor: "obligatorio" no aplica (requiredTrue obligaría a marcarlo).
  if (required && f.type !== 'boolean') v.push(Validators.required);
  if (f.minLength) v.push(Validators.minLength(f.minLength));
  if (f.maxLength) v.push(Validators.maxLength(f.maxLength));
  if (f.min !== undefined) v.push(Validators.min(f.min));
  if (f.max !== undefined) v.push(Validators.max(f.max));
  if (f.pattern) v.push(Validators.pattern(f.pattern));
  if (f.type === 'email') v.push(Validators.email);
  if (f.type === 'number') v.push(Validators.pattern(/^-?\d*$/));
  return v;
}

/** Mínimo/máximo de filas de una lista repetible. */
const itemsCount = (min?: number, max?: number): ValidatorFn => (c: AbstractControl): ValidationErrors | null => {
  const n = (c as FormArray).length;
  if (min && n < min) return { minItems: { min } };
  if (max && n > max) return { maxItems: { max } };
  return null;
};

/** Grupo de una fila de una lista repetible. */
export function buildItem(f: FieldDef, raw?: Record<string, unknown> | null): FormGroup {
  const controls: Record<string, AbstractControl> = {};
  for (const sub of f.itemFields ?? []) {
    controls[sub.key] = new FormControl(toControlValue(sub, raw ? raw[sub.key] : sub.default), validatorsFor(sub, !!sub.required));
  }
  return new FormGroup(controls);
}

function buildControl(f: FieldDef, raw: unknown): AbstractControl {
  if (f.type === 'array') {
    const rows = Array.isArray(raw) ? raw : [];
    const items = rows.length ? rows.map((r) => buildItem(f, r)) : Array.from({ length: f.minItems ?? 0 }, () => buildItem(f));
    return new FormArray(items, itemsCount(f.minItems, f.maxItems));
  }
  return new FormControl(toControlValue(f, raw), validatorsFor(f, !!f.required));
}

/** ISO del backend → valor de <input type="datetime-local"> (hora local: 2026-12-02T15:30). */
export function toLocalInput(raw: unknown): string {
  const d = new Date(raw as string);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Valor del backend → valor del control. */
function toControlValue(f: FieldDef, raw: unknown): unknown {
  if (raw === undefined || raw === null) return f.type === 'boolean' ? false : '';
  if (f.type === 'date' && typeof raw === 'string') return raw.slice(0, 10);
  if (f.type === 'time' && typeof raw === 'string') return raw.slice(0, 5); // "06:00:00" (TIME de Postgres) → "06:00"
  if (f.type === 'datetime') return toLocalInput(raw);
  if (NUMERIC.has(f.type)) return String(Number(raw)); // "12.5000" (NUMERIC de Postgres) → "12.5"
  return raw;
}

/** Valor del control → valor para el backend ('' → null, números como número). */
function toPayloadValue(f: FieldDef, v: unknown): unknown {
  if (f.type === 'array') {
    return (v as Record<string, unknown>[]).map((item) => {
      const out: Record<string, unknown> = {};
      for (const sub of f.itemFields ?? []) {
        const pv = toPayloadValue(sub, item[sub.key]);
        if (pv !== null) out[sub.key] = pv;
      }
      return out;
    });
  }
  if (f.type === 'boolean') return !!v;
  if (v === '' || v === undefined || v === null) return null;
  if (f.type === 'datetime') {
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (NUMERIC.has(f.type)) {
    const n = Number(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return typeof v === 'string' ? v.trim() : v;
}

/** Un campo de "solo crear" se muestra pero no se edita después. */
export const isLocked = (f: FieldDef, mode: FormMode) => mode === 'edit' && !!f.createOnly;

/**
 * Construye el FormGroup de un recurso y mantiene las reglas dinámicas: al cambiar un valor,
 * los campos con visibleWhen se habilitan/deshabilitan (un control deshabilitado no se valida
 * ni se envía) y los requiredWhen ganan o pierden el Validators.required.
 */
export interface DynamicFormOptions {
  /** Para campos con `permission`: sin el permiso el campo no se muestra ni se envía. */
  can?: (permission: string) => boolean;
  /** Para campos con `feature`: si el plan no la incluye, el campo no se muestra ni se envía. */
  hasFeature?: (feature: string) => boolean;
}

export class DynamicForm {
  readonly group: FormGroup;
  readonly fields: FieldDef[];
  private readonly visible = new Map<string, boolean>();
  private readonly can: (permission: string) => boolean;
  private readonly hasFeature: (feature: string) => boolean;

  constructor(readonly sections: FormSection[], readonly mode: FormMode, initial: Record<string, unknown> | null, destroyRef?: DestroyRef, opts: DynamicFormOptions = {}) {
    this.can = opts.can ?? (() => true);
    this.hasFeature = opts.hasFeature ?? (() => true);
    this.fields = allFields(sections);
    const controls: Record<string, AbstractControl> = {};
    for (const f of this.fields) {
      const raw = initial ? initial[f.key] : f.default;
      controls[f.key] = buildControl(f, raw);
      if (isLocked(f, mode)) controls[f.key].disable({ emitEvent: false });
    }
    this.group = new FormGroup(controls);
    this.applyRules();
    const sub = this.group.valueChanges.subscribe(() => this.applyRules());
    destroyRef?.onDestroy(() => sub.unsubscribe());
  }

  /** Valores actuales incluyendo deshabilitados (para evaluar reglas). */
  values(): FormValues {
    return this.group.getRawValue();
  }

  array(f: FieldDef): FormArray<FormGroup> {
    return this.group.get(f.key) as FormArray<FormGroup>;
  }

  isVisible(f: FieldDef): boolean {
    return this.visible.get(f.key) ?? true;
  }

  isRequired(f: FieldDef): boolean {
    return !!f.required || !!f.requiredWhen?.(this.values());
  }

  /** Secciones con al menos un campo visible. */
  visibleSections(): FormSection[] {
    return this.sections.filter((s) => s.fields.some((f) => this.isVisible(f)));
  }

  /**
   * Cuerpo para POST/PATCH: solo campos visibles y editables. En edición, solo los que cambiaron
   * (el backend acepta parciales y así no se pisan cambios de otra persona en otros campos).
   */
  payload(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const f of this.fields) {
      const c = this.group.get(f.key)!;
      if (c.disabled) continue;
      if (this.mode === 'edit' && !c.dirty) continue;
      const v = toPayloadValue(f, c.value);
      // Al crear no se envían vacíos: el backend aplica sus valores por defecto.
      if (this.mode === 'create' && v === null) continue;
      out[f.key] = v;
    }
    return out;
  }

  private applyRules(): void {
    const values = this.values();
    for (const f of this.fields) {
      const c = this.group.get(f.key)!;
      const show = (!f.permission || this.can(f.permission)) && (!f.feature || this.hasFeature(f.feature)) && (f.visibleWhen ? f.visibleWhen(values) : true);
      this.visible.set(f.key, show);
      const shouldEnable = show && !isLocked(f, this.mode);
      if (shouldEnable && c.disabled) c.enable({ emitEvent: false });
      if (!shouldEnable && c.enabled) c.disable({ emitEvent: false });

      if (f.requiredWhen) {
        const want = f.requiredWhen(values) || !!f.required;
        if (want !== c.hasValidator(Validators.required)) {
          c.setValidators(validatorsFor(f, want));
          c.updateValueAndValidity({ emitEvent: false });
        }
      }
    }
  }
}
