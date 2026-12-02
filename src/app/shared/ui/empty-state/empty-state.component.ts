import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * Estado vacío o de error de una sección. El botón de acción va proyectado:
 *   <app-empty-state icon="apartment" title="Aún no hay inmuebles" message="Crea el primero…">
 *     <a class="btn btn-primary" routerLink="nuevo">Crear inmueble</a>
 *   </app-empty-state>
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // attr.title null: que el input `title` no quede como tooltip nativo sobre todo el bloque.
  host: { '[attr.data-tone]': 'tone()', '[class.compact]': 'compact()', '[attr.title]': 'null' },
})
export class EmptyStateComponent {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly tone = input<'neutral' | 'danger'>('neutral');
  /** Menos espacio vertical (dentro de tarjetas o tablas). */
  readonly compact = input(false, { transform: booleanAttribute });
}
