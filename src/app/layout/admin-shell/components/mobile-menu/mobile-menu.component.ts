import { Component, input, output } from '@angular/core';
import { NavSection } from '../../../navigation';
import { SidebarComponent } from '../sidebar/sidebar.component';

/** Cajón lateral con el mismo sidebar, para pantallas pequeñas. */
@Component({
  selector: 'app-mobile-menu',
  standalone: true,
  imports: [SidebarComponent],
  templateUrl: './mobile-menu.component.html',
  styleUrl: './mobile-menu.component.scss',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class MobileMenuComponent {
  readonly open = input(false);
  readonly sections = input.required<NavSection[]>();
  readonly subtitle = input('');
  readonly closed = output<void>();
}
