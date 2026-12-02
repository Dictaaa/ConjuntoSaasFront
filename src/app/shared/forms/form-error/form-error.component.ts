import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { errorMessage, shouldShowError } from '../form-errors';

/**
 * Mensaje de error de un control, visible cuando ya fue tocado.
 *   <app-form-error [control]="form.controls.email" />
 * Sin OnPush a propósito: el estado del control (touched, errors) no es una señal.
 */
@Component({
  selector: 'app-form-error',
  standalone: true,
  templateUrl: './form-error.component.html',
  styleUrl: './form-error.component.scss',
})
export class FormErrorComponent {
  readonly control = input<AbstractControl | null>(null);
  /** Mensajes propios por clave de error: { pattern: 'Solo números' }. */
  readonly messages = input<Record<string, string | ((e: any) => string)>>({});
  /** Mostrar aunque el control no haya sido tocado. */
  readonly force = input(false);
  readonly id = input<string>();

  get message(): string | null {
    const c = this.control();
    if (!c || (!this.force() && !shouldShowError(c))) return null;
    return errorMessage(c.errors, this.messages());
  }
}
