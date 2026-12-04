import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHostComponent } from './shared/ui/toast-host/toast-host.component';
import { ConfirmDialogComponent } from './shared/ui/confirm-dialog/confirm-dialog.component';
import { TourOverlayComponent } from './shared/ui/tour-overlay/tour-overlay.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent, ConfirmDialogComponent, TourOverlayComponent],
  templateUrl: './app.component.html',
})
export class AppComponent {}
