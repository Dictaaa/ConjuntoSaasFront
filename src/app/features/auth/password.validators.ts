import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Misma regla que el backend (auth.validator.js): 10-128 caracteres, minúsculas, mayúsculas y números. */
export const strongPassword: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '');
  if (!v) return null; // de "requerido" se encarga Validators.required
  const ok = v.length >= 10 && v.length <= 128 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v);
  return ok ? null : { strongPassword: true };
};

export const PASSWORD_HINT = 'Mínimo 10 caracteres, con mayúsculas, minúsculas y números';

/** Validador de grupo: `newPassword` y `confirm` deben coincidir. */
export const passwordsMatch: ValidatorFn = (g: AbstractControl): ValidationErrors | null =>
  g.get('newPassword')?.value === g.get('confirm')?.value ? null : { mismatch: true };
