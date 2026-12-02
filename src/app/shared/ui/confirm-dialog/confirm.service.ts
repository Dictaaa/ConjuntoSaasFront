import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 'danger' para acciones destructivas o irreversibles. */
  tone?: 'primary' | 'danger';
  icon?: string;
}

interface PendingConfirm extends Required<Omit<ConfirmOptions, 'message' | 'icon'>> {
  message?: string;
  icon?: string;
  resolve: (ok: boolean) => void;
}

/**
 * Confirmaciones con un solo diálogo global (app-confirm-dialog en AppComponent):
 *   if (await this.confirm.ask({ title: '¿Anular la factura FV-120?', tone: 'danger', confirmLabel: 'Anular' })) { … }
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<PendingConfirm | null>(null);

  ask(opts: ConfirmOptions): Promise<boolean> {
    // Si había otra pregunta abierta, se responde "no" antes de mostrar la nueva.
    this.current()?.resolve(false);
    return new Promise<boolean>((resolve) => {
      this.current.set({
        confirmLabel: 'Confirmar',
        cancelLabel: 'Cancelar',
        tone: 'primary',
        ...opts,
        resolve,
      });
    });
  }

  /** Atajo para eliminar: "¿Eliminar {what}?" con tono de peligro. */
  delete(what: string, message = 'Esta acción no se puede deshacer.'): Promise<boolean> {
    return this.ask({ title: `¿Eliminar ${what}?`, message, confirmLabel: 'Eliminar', tone: 'danger', icon: 'delete' });
  }

  respond(ok: boolean): void {
    const c = this.current();
    if (!c) return;
    this.current.set(null);
    c.resolve(ok);
  }
}
