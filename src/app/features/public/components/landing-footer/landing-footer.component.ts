
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND, whatsappLink } from '../../../../core/brand';

@Component({
  selector: 'app-landing-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing-footer.component.html',
  styleUrl: './landing-footer.component.scss',
})
export class LandingFooterComponent {
  readonly year = new Date().getFullYear();
  readonly brand = BRAND;
  readonly whatsapp = whatsappLink('Hola, quiero información sobre Habirah');
}
