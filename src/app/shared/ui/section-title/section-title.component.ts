import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Título de una sección dentro de una página (tarjetas, pestañas, bloques de formulario). Acciones proyectadas. */
@Component({
  selector: 'app-section-title',
  standalone: true,
  templateUrl: './section-title.component.html',
  styleUrl: './section-title.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.title]': 'null' },
})
export class SectionTitleComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>();
}
