import {
  ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, effect, input, model, output, viewChild,
} from '@angular/core';

/**
 * Ventana modal sobre `<dialog>` nativo (foco atrapado, Escape y fondo incluidos).
 *   <app-modal [(open)]="editing" heading="Editar inmueble">
 *     …formulario…
 *     <ng-container footer>
 *       <button class="btn btn-outline" (click)="editing.set(false)">Cancelar</button>
 *       <button class="btn btn-primary" (click)="save()">Guardar</button>
 *     </ng-container>
 *   </app-modal>
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
  readonly open = model(false);
  readonly heading = input<string>();
  /** Nombre accesible si no hay `heading` visible. */
  readonly label = input<string>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Impide cerrar con Escape, con el fondo o con la X (p. ej. mientras se guarda). */
  readonly locked = input(false, { transform: booleanAttribute });
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) el.showModal?.();
      else if (!this.open() && el.open) el.close();
    });
  }

  close(): void {
    if (this.locked()) return;
    this.open.set(false);
  }

  /** Escape: el navegador cierra el dialog; lo sincronizamos (o lo impedimos si está bloqueado). */
  onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  /** Clic en el fondo (el propio <dialog>, fuera de la caja). */
  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  onClosed(): void {
    if (this.open()) this.open.set(false);
    this.closed.emit();
  }
}
