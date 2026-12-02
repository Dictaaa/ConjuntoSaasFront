import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../../../navigation';

/** Botones grandes de portería (ya filtrados por permisos). */
@Component({
  selector: 'app-quick-actions',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './quick-actions.component.html',
  styleUrl: './quick-actions.component.scss',
})
export class QuickActionsComponent {
  readonly actions = input.required<NavItem[]>();
}
