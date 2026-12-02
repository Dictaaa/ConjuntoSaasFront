import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LandingHeaderComponent } from '../../components/landing-header/landing-header.component';
import { LandingFooterComponent } from '../../components/landing-footer/landing-footer.component';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, LandingHeaderComponent, LandingFooterComponent],
  templateUrl: './public-layout.component.html',
})
export class PublicLayoutComponent {}