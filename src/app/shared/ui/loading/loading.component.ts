import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Indicador de carga.
 *   <app-loading />                          spinner con texto
 *   <app-loading variant="skeleton" [rows]="5" />  filas de esqueleto (listados, tarjetas)
 */
@Component({
  selector: 'app-loading',
  standalone: true,
  templateUrl: './loading.component.html',
  styleUrl: './loading.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingComponent {
  readonly variant = input<'spinner' | 'skeleton'>('spinner');
  readonly label = input('Cargando…');
  readonly rows = input(4);

  readonly items = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
