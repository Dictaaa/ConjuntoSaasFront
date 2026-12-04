import { Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavSection, filterNav } from '../../../navigation';
import { injectNavFilter } from '../../../nav-filter';
import { BRAND } from '../../../../core/brand';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly allowed = injectNavFilter();
  readonly brandName = BRAND.name;

  readonly sections = input.required<NavSection[]>();
  readonly subtitle = input<string>('');
  /** Se emite al hacer clic en un enlace (el menú móvil lo usa para cerrarse). */
  readonly navigated = output<void>();

  readonly visible = computed(() => filterNav(this.sections(), this.allowed));
}
