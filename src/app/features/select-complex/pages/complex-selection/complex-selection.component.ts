import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { Membership } from '../../../../shared/models/membership';
import { ComplexCardComponent } from '../../components/complex-card/complex-card.component';

@Component({
  selector: 'app-complex-selection',
  standalone: true,
  imports: [ComplexCardComponent],
  templateUrl: './complex-selection.component.html',
  styleUrl: './complex-selection.component.scss',
})
export class ComplexSelectionComponent {
  readonly session = inject(SessionService);
  readonly ctx = inject(ComplexContextService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  choose(m: Membership): void {
    this.ctx.select(m.complex!.id);
    this.router.navigateByUrl(this.auth.landingRoute());
  }
}