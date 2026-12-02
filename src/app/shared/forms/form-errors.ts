import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';
import { ApiError, isApiError } from '../models/api-error';
import { formatNumber } from '../format/format';

type Message = string | ((error: any) => string);

/** Mensajes por clave de error de validación (Angular y validadores propios). */
export const DEFAULT_ERROR_MESSAGES: Record<string, Message> = {
  required: 'Este campo es obligatorio',
  email: 'Ingresa un correo válido',
  minlength: (e) => `Mínimo ${e.requiredLength} caracteres`,
  maxlength: (e) => `Máximo ${e.requiredLength} caracteres`,
  min: (e) => `El valor mínimo es ${formatNumber(e.min)}`,
  max: (e) => `El valor máximo es ${formatNumber(e.max)}`,
  pattern: 'El formato no es válido',
  strongPassword: 'Mínimo 10 caracteres, con mayúsculas, minúsculas y números',
  mismatch: 'Los valores no coinciden',
  minItems: (e) => (e.min === 1 ? 'Agrega al menos una fila' : `Agrega al menos ${e.min} filas`),
  maxItems: (e) => `Máximo ${e.max} filas`,
  // Error que viene del backend (applyServerErrors): el mensaje va en el propio error.
  server: (e) => String(e),
};

/** Primer mensaje de error de un control (o null si es válido). */
export function errorMessage(errors: ValidationErrors | null | undefined, custom: Record<string, Message> = {}): string | null {
  if (!errors) return null;
  const key = Object.keys(errors)[0];
  if (!key) return null;
  const msg = custom[key] ?? DEFAULT_ERROR_MESSAGES[key];
  if (!msg) return 'Valor no válido';
  return typeof msg === 'function' ? msg(errors[key]) : msg;
}

/** Mostrar el error solo cuando el usuario ya interactuó o intentó enviar. */
export const shouldShowError = (c: AbstractControl | null | undefined): boolean => !!c && c.invalid && (c.touched || c.dirty);

/**
 * Pasa los errores de validación del backend (400 BAD_REQUEST / 422 VALIDATION_ERROR con
 * `details: [{ field, message }]`) a los controles del formulario, como error `server`.
 * Devuelve los mensajes que no correspondieron a ningún campo (para mostrarlos arriba del form).
 */
export function applyServerErrors(form: FormGroup, error: unknown): string[] {
  if (!isApiError(error) || !Array.isArray((error as ApiError).details)) return [];
  const rest: string[] = [];
  for (const d of (error as ApiError).details as { field?: string; message?: string }[]) {
    const ctrl = d.field ? form.get(d.field) : null;
    if (ctrl && d.message) {
      ctrl.setErrors({ ...(ctrl.errors ?? {}), server: d.message });
      ctrl.markAsTouched();
    } else if (d.message) {
      rest.push(d.field ? `${d.field}: ${d.message}` : d.message);
    }
  }
  return rest;
}

/** Marca todo como tocado para que se vean los errores al intentar enviar. Devuelve si el form es válido. */
export function validateForm(form: AbstractControl): boolean {
  form.markAllAsTouched();
  return form.valid;
}
