import { Component, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PORTAL_NAV } from '../navigation';
import { injectNavFilter } from '../nav-filter';
import { BottomNavigationComponent } from './components/bottom-navigation/bottom-navigation.component';
import { PortalHeaderComponent } from './components/portal-header/portal-header.component';

/** Shell del portal de residentes y propietarios (mobile-first). */
@Component({
  selector: 'app-portal-shell',
  standalone: true,
  imports: [RouterOutlet, PortalHeaderComponent, BottomNavigationComponent],
  templateUrl: './portal-shell.component.html',
  styleUrl: './portal-shell.component.scss',
})
export class PortalShellComponent {
  private readonly allowed = injectNavFilter();

  readonly items = computed(() => PORTAL_NAV.filter(this.allowed));
  readonly primary = computed(() => this.items().filter((i) => i.primary).slice(0, 5));
}
