import { Component, input, output } from '@angular/core';
import { Membership } from '../../../../shared/models/membership';

@Component({
  selector: 'app-complex-card',
  standalone: true,
  templateUrl: './complex-card.component.html',
  styleUrl: './complex-card.component.scss',
})
export class ComplexCardComponent {
  readonly membership = input.required<Membership>();
  readonly picked = output<Membership>();
}