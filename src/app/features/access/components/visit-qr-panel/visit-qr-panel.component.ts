import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { toDataURL } from 'qrcode';
import { ToastService } from '../../../../core/notifications/toast.service';

/** Estados en que la visita aún puede entrar (los mismos de WAITING_VISIT en access.resources; sin importarlo para evitar un ciclo). */
const WAITING_VISIT = ['preauthorized', 'expected'];

/**
 * Panel del detalle de una visita pendiente: el código QR para el visitante, listo para enviarlo por WhatsApp,
 * descargarlo o copiarlo. En portería se lee con la cámara o un lector (pantalla "Ingreso con QR").
 */
@Component({
  selector: 'app-visit-qr-panel',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './visit-qr-panel.component.html',
  styleUrl: './visit-qr-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitQrPanelComponent {
  // Contrato de los paneles del detalle (DetailPanelInputs).
  readonly row = input.required<any>();
  readonly resource = input<unknown>();
  readonly reload = input<() => void>();

  private readonly toast = inject(ToastService);

  readonly token = computed<string | null>(() => this.row()?.qrToken ?? null);
  /** Solo mientras la visita puede entrar; después el código ya no sirve. */
  readonly visible = computed(() => !!this.token() && WAITING_VISIT.includes(this.row()?.status));
  readonly image = signal<string | null>(null);
  readonly canShareFile = signal(false);

  readonly visitor = computed(() => this.row()?.visitor?.fullName ?? 'tu visita');
  readonly unit = computed(() => this.row()?.unit?.code ?? null);
  readonly until = computed<string | null>(() => this.row()?.validUntil ?? this.row()?.qrExpiresAt ?? null);

  constructor() {
    effect((onCleanup) => {
      const token = this.visible() ? this.token() : null;
      let alive = true;
      onCleanup(() => (alive = false));
      if (!token) return this.image.set(null);
      // Corrección de errores media y buen margen: se lee bien desde la pantalla de un celular con brillo bajo.
      toDataURL(token, { errorCorrectionLevel: 'M', margin: 2, width: 512, color: { dark: '#1f1e19', light: '#ffffff' } })
        .then((url) => {
          if (!alive) return;
          this.image.set(url);
          this.canShareFile.set(this.supportsFileShare(url));
        })
        .catch(() => alive && this.image.set(null));
    });
  }

  private message(): string {
    const until = this.until();
    const when = until ? ` Es válido hasta el ${new Date(until).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}.` : '';
    const unit = this.unit() ? ` al ${this.unit()}` : '';
    return `Hola, ${this.visitor()}. Te autoricé la entrada${unit}. En portería muestra este código QR.${when}\nSi no pueden leerlo, el código es: ${this.token()}`;
  }

  private fileName(): string {
    return `visita-${(this.visitor() || 'qr').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
  }

  private file(url: string): File {
    const bin = atob(url.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], this.fileName(), { type: 'image/png' });
  }

  private supportsFileShare(url: string): boolean {
    try {
      return typeof navigator.canShare === 'function' && navigator.canShare({ files: [this.file(url)] });
    } catch {
      return false;
    }
  }

  /** En el celular abre el menú de compartir con la imagen (WhatsApp incluido); si no se puede, WhatsApp con el texto. */
  async share(): Promise<void> {
    const url = this.image();
    if (url && this.canShareFile()) {
      try {
        await navigator.share({ files: [this.file(url)], text: this.message() });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return; // el usuario cerró el menú
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(this.message())}`, '_blank', 'noopener');
  }

  download(): void {
    const url = this.image();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = this.fileName();
    a.click();
  }

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.token() ?? '');
      this.toast.success('Código copiado');
    } catch {
      this.toast.error('No se pudo copiar el código');
    }
  }
}
