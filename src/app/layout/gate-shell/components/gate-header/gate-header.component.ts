import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { UserMenuComponent } from '../../../admin-shell/components/user-menu/user-menu.component';
import { TourButtonComponent } from '../../../../shared/ui/tour-button/tour-button.component';

@Component({
  selector: 'app-gate-header',
  standalone: true,
  imports: [DatePipe, UserMenuComponent, TourButtonComponent],
  templateUrl: './gate-header.component.html',
  styleUrl: './gate-header.component.scss',
})
export class GateHeaderComponent {
  readonly ctx = inject(ComplexContextService);
  readonly now = signal(new Date());

  constructor() {
    const id = setInterval(() => this.now.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
