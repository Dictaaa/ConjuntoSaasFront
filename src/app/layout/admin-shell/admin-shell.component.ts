import { Component, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { ADMIN_NAV, PLATFORM_NAV } from '../navigation';
import { TourService } from '../../core/tour/tour.service';
import { AssistantWidgetComponent } from '../../shared/ui/assistant-widget/assistant-widget.component';
import { MobileMenuComponent } from './components/mobile-menu/mobile-menu.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TopbarComponent } from './components/topbar/topbar.component';

/** Shell de administración. También lo usa /platform (data: { area: 'platform' }). */
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, MobileMenuComponent, AssistantWidgetComponent],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent {
  readonly plan = inject(PlanFeaturesService);

  /** Viene de data.area de la ruta (withComponentInputBinding). */
  readonly area = input<'admin' | 'platform'>('admin');
  readonly menuOpen = signal(false);

  readonly sections = computed(() => (this.area() === 'platform' ? PLATFORM_NAV : ADMIN_NAV));
  readonly subtitle = computed(() => (this.area() === 'platform' ? 'Plataforma' : 'Administración'));
  readonly notice = computed(() => (this.area() === 'admin' ? this.plan.notice() : null));

  constructor() {
    // Primera visita al área: recorrido guiado (administración o consola de la plataforma).
    const tour = inject(TourService);
    afterNextRender(() => tour.autoStart(this.area()));
  }
}
