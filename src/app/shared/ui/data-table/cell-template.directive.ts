import { Directive, TemplateRef, inject, input } from '@angular/core';

export interface CellContext<T = unknown> {
  $implicit: T;
  value: unknown;
  index: number;
}

/**
 * Plantilla personalizada para una columna de app-data-table:
 *   <ng-template appCell="actions" let-row>
 *     <button class="btn btn-ghost" (click)="edit(row)">Editar</button>
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[appCell]', standalone: true })
export class CellTemplateDirective<T = unknown> {
  readonly key = input.required<string>({ alias: 'appCell' });
  /** Solo para tipar `let-row` en la plantilla: [appCellOf]="list.rows()". */
  readonly of = input<readonly T[] | null>(null, { alias: 'appCellOf' });
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_dir: CellTemplateDirective<T>, ctx: unknown): ctx is CellContext<T> {
    return true;
  }
}
