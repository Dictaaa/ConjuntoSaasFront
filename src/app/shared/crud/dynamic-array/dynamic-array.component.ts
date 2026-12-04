import { Component, input } from '@angular/core';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FormErrorComponent } from '../../forms/form-error/form-error.component';
import { DynamicFieldComponent } from '../dynamic-field/dynamic-field.component';
import { buildItem } from '../dynamic-form';
import { FieldDef } from '../resource.models';

/**
 * Lista repetible de un FieldDef type 'array' (ej. ítems de factura): una fila por elemento
 * con sus sub-campos, agregar/quitar filas y un resumen opcional (total).
 * Sin OnPush: el estado del FormArray no es una señal.
 */
@Component({
  selector: 'app-dynamic-array',
  host: { '[attr.data-tour]': "'field:' + field().key" },
  standalone: true,
  imports: [FormErrorComponent, DynamicFieldComponent],
  templateUrl: './dynamic-array.component.html',
  styleUrl: './dynamic-array.component.scss',
})
export class DynamicArrayComponent {
  readonly field = input.required<FieldDef>();
  readonly array = input.required<FormArray<FormGroup>>();

  get rows(): FormGroup[] {
    return this.array().controls;
  }

  get canAdd(): boolean {
    const max = this.field().maxItems;
    return this.array().enabled && (!max || this.rows.length < max);
  }

  canRemove(): boolean {
    return this.array().enabled && this.rows.length > (this.field().minItems ?? 0);
  }

  control(row: FormGroup, sub: FieldDef): FormControl {
    return row.get(sub.key) as FormControl;
  }

  add(): void {
    this.array().push(buildItem(this.field()));
    this.array().markAsDirty();
  }

  remove(i: number): void {
    this.array().removeAt(i);
    this.array().markAsDirty();
    this.array().markAsTouched();
  }

  get summary(): string | null {
    return this.field().summary?.(this.array().getRawValue()) ?? null;
  }
}
