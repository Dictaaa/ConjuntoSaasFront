import { Component, afterNextRender, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GATE_ACTIONS } from '../navigation';
import { injectNavFilter } from '../nav-filter';
import { TourService } from '../../core/tour/tour.service';
import { AssistantWidgetComponent } from '../../shared/ui/assistant-widget/assistant-widget.component';
import { GateHeaderComponent } from './components/gate-header/gate-header.component';
import { QuickActionsComponent } from './components/quick-actions/quick-actions.component';

/** Shell de portería: pensado para tablet/pantalla táctil, botones grandes. */
@Component({
  selector: 'app-gate-shell',
  standalone: true,
  imports: [RouterOutlet, GateHeaderComponent, QuickActionsComponent, AssistantWidgetComponent],
  templateUrl: './gate-shell.component.html',
  styleUrl: './gate-shell.component.scss',
})
export class GateShellComponent {
  private readonly allowed = injectNavFilter();
  readonly actions = computed(() => GATE_ACTIONS.filter(this.allowed));

  constructor() {
    const tour = inject(TourService);
    afterNextRender(() => tour.autoStart('gate'));
  }
}
