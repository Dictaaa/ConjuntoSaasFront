import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ModalComponent } from '../modal/modal.component';
import { ConfirmService } from './confirm.service';

/** Diálogo global de confirmación. Va una sola vez en AppComponent; se usa con ConfirmService.ask(). */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly confirm = inject(ConfirmService);
  readonly open = computed(() => !!this.confirm.current());
}
