import { Component, computed, input } from '@angular/core';
import { InfoTipComponent } from '../../ui/info-tip/info-tip.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormErrorComponent } from '../../forms/form-error/form-error.component';
import { shouldShowError } from '../../forms/form-errors';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { RelationSelectComponent } from '../relation-select/relation-select.component';
import { FieldDef } from '../resource.models';

let seq = 0;

/**
 * Pinta un campo de un FieldDef: etiqueta, control según el tipo, unidad, ayuda y error.
 * Sin OnPush: el estado del control (touched, errors) no es una señal.
 */
@Component({
  selector: 'app-dynamic-field',
  standalone: true,
  imports: [ReactiveFormsModule, FormErrorComponent, RelationSelectComponent, FileUploadComponent, InfoTipComponent],
  templateUrl: './dynamic-field.component.html',
  styleUrl: './dynamic-field.component.scss',
  // data-tour: los tutoriales guiados pueden señalar un campo concreto ("field:<key>")
  host: { '[class.full]': 'field().full || field().type === "textarea"', '[class.invalid]': 'invalid', '[attr.data-tour]': "'field:' + field().key" },
})
export class DynamicFieldComponent {
  readonly field = input.required<FieldDef>();
  readonly control = input.required<FormControl>();
  readonly required = input(false);
  /** Ids a excluir de un campo de relación (ej. el propio registro). */
  readonly exclude = input<string[]>([]);

  readonly id = `df-${++seq}`;
  readonly inputType = computed(() => {
    const t = this.field().type;
    return t === 'email' || t === 'tel' || t === 'date' || t === 'time' ? t : t === 'datetime' ? 'datetime-local' : 'text';
  });
  readonly inputMode = computed(() => {
    const t = this.field().type;
    return t === 'number' ? 'numeric' : t === 'decimal' ? 'decimal' : t === 'tel' ? 'tel' : null;
  });

  get invalid(): boolean {
    return shouldShowError(this.control());
  }
}
