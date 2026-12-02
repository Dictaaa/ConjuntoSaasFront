import { Component, input } from '@angular/core';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { UnitStatementComponent } from '../unit-statement/unit-statement.component';

/** Panel del detalle de inmueble: resumen del estado de cuenta (requiere invoices.view, ver properties.resources). */
@Component({
  selector: 'app-unit-statement-panel',
  standalone: true,
  imports: [UnitStatementComponent],
  template: `<app-unit-statement [unitId]="row().id" [compact]="true" />`,
})
export class UnitStatementPanelComponent {
  // DetailPanelInputs
  readonly row = input.required<{ id: string }>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();
}
