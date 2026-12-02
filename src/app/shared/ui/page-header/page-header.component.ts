import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BreadcrumbComponent, BreadcrumbItem } from '../breadcrumb/breadcrumb.component';

/**
 * Encabezado de cada página interna: migas, título, subtítulo y acciones a la derecha.
 *   <app-page-header title="Inmuebles" subtitle="120 unidades" [breadcrumbs]="crumbs">
 *     <a class="btn btn-primary" routerLink="nuevo">Nuevo</a>
 *   </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterLink, BreadcrumbComponent],
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.title]': 'null' },
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>();
  readonly breadcrumbs = input<BreadcrumbItem[]>([]);
  /** Muestra una flecha "volver" a este link (páginas de detalle y formularios). */
  readonly backLink = input<string | unknown[] | null>(null);
}
