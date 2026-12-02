import { Component, booleanAttribute, contentChild, input } from '@angular/core';
import { AbstractControl, NgControl, Validators } from '@angular/forms';
import { FormErrorComponent } from '../form-error/form-error.component';
import { shouldShowError } from '../form-errors';

let nextId = 0;

/**
 * Campo de formulario: etiqueta, control proyectado, ayuda y error.
 *   <app-form-field label="Correo" for="email" hint="Le llegarán las notificaciones">
 *     <input id="email" class="form-control" formControlName="email" />
 *   </app-form-field>
 * Detecta el control (formControlName/ngModel) para marcar "obligatorio" y mostrar el error.
 * Sin OnPush a propósito: el estado del control no es una señal.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [FormErrorComponent],
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
  host: { '[class.invalid]': 'invalid', '[class.full]': 'full()' },
})
export class FormFieldComponent {
  readonly label = input<string>();
  /** id del control proyectado, para enlazar la etiqueta. */
  readonly for = input<string>();
  readonly hint = input<string>();
  /** Forzar el asterisco de obligatorio (si no, se deduce de Validators.required). */
  readonly required = input(false, { transform: booleanAttribute });
  /** Ocupa toda la fila en un .form-grid. */
  readonly full = input(false, { transform: booleanAttribute });
  readonly messages = input<Record<string, string | ((e: any) => string)>>({});

  private readonly ngControl = contentChild(NgControl);
  readonly errorId = `ff-err-${++nextId}`;

  get control(): AbstractControl | null {
    return this.ngControl()?.control ?? null;
  }
  get isRequired(): boolean {
    return this.required() || !!this.control?.hasValidator(Validators.required);
  }
  get invalid(): boolean {
    return shouldShowError(this.control);
  }
}
