import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, ElementRef, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';

/** Lector nativo de códigos (Chrome/Edge en Android, Chrome de escritorio, Safari reciente). */
interface NativeDetector { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>; }
declare const BarcodeDetector: { new (opts: { formats: string[] }): NativeDetector; getSupportedFormats?: () => Promise<string[]> } | undefined;

type CameraState = 'starting' | 'scanning' | 'paused' | 'denied' | 'unavailable' | 'error';

const SCAN_EVERY_MS = 180;
/** No repetir el mismo código mientras sigue frente a la cámara. */
const SAME_CODE_COOLDOWN_MS = 4000;

/**
 * Lee códigos QR con la cámara (la trasera en celulares y tabletas). Usa el lector nativo del navegador si existe y,
 * si no (iPhone antiguos, Firefox), jsQR, que se descarga solo cuando hace falta. Emite cada código leído;
 * con `paused` deja de leer (mientras se valida) sin apagar la cámara.
 */
@Component({
  selector: 'app-camera-scanner',
  standalone: true,
  templateUrl: './camera-scanner.component.html',
  styleUrl: './camera-scanner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CameraScannerComponent {
  readonly paused = input(false);
  readonly scanned = output<string>();

  readonly state = signal<CameraState>('starting');
  readonly torchAvailable = signal(false);
  readonly torchOn = signal(false);
  readonly flash = signal(false);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private canvas: HTMLCanvasElement | null = null;
  private detect: ((v: HTMLVideoElement) => Promise<string | null>) | null = null;
  private last = { code: '', at: 0 };
  private destroyed = false;

  constructor() {
    afterNextRender(() => void this.start());
    effect(() => {
      const p = this.paused();
      untracked(() => {
        if (this.state() === 'scanning' || this.state() === 'paused') this.state.set(p ? 'paused' : 'scanning');
        if (!p) this.loop();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.stop();
    });
  }

  async start(): Promise<void> {
    this.stop();
    this.state.set('starting');
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) return this.state.set('unavailable');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (this.destroyed) return this.stop();
      const v = this.video().nativeElement;
      v.srcObject = this.stream;
      await v.play();
      this.detect = await this.makeDetector();
      const track = this.stream.getVideoTracks()[0];
      const caps = (track?.getCapabilities?.() ?? {}) as { torch?: boolean };
      this.torchAvailable.set(!!caps.torch);
      this.state.set(this.paused() ? 'paused' : 'scanning');
      this.loop();
    } catch (e) {
      const name = (e as DOMException)?.name;
      this.state.set(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'unavailable' : 'error');
    }
  }

  async toggleTorch(): Promise<void> {
    const track = this.stream?.getVideoTracks()[0];
    if (!track) return;
    const on = !this.torchOn();
    try {
      await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
      this.torchOn.set(on);
    } catch {
      this.torchAvailable.set(false);
    }
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.torchOn.set(false);
  }

  private loop(): void {
    clearTimeout(this.timer);
    if (this.destroyed || this.state() !== 'scanning' || !this.detect) return;
    this.timer = setTimeout(async () => {
      if (this.state() !== 'scanning' || !this.detect) return;
      const v = this.video().nativeElement;
      try {
        const code = v.readyState >= 2 ? await this.detect(v) : null;
        if (code && this.state() === 'scanning') this.emit(code.trim());
      } catch {
        /* un cuadro que no se pudo leer: se intenta con el siguiente */
      }
      this.loop();
    }, SCAN_EVERY_MS);
  }

  private emit(code: string): void {
    const now = Date.now();
    if (!code || (code === this.last.code && now - this.last.at < SAME_CODE_COOLDOWN_MS)) return;
    this.last = { code, at: now };
    this.flash.set(true);
    setTimeout(() => this.flash.set(false), 350);
    navigator.vibrate?.(80);
    this.scanned.emit(code);
  }

  private async makeDetector(): Promise<(v: HTMLVideoElement) => Promise<string | null>> {
    try {
      if (typeof BarcodeDetector !== 'undefined' && (await BarcodeDetector.getSupportedFormats?.())?.includes('qr_code')) {
        const native = new BarcodeDetector({ formats: ['qr_code'] });
        return async (v) => (await native.detect(v))[0]?.rawValue ?? null;
      }
    } catch {
      /* sin lector nativo: jsQR */
    }
    const { default: jsQR } = await import('jsqr');
    return async (v) => {
      // Se reduce el cuadro: más rápido y suficiente para un QR a 20-40 cm.
      const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
      const w = Math.round(v.videoWidth * scale);
      const h = Math.round(v.videoHeight * scale);
      if (!w || !h) return null;
      this.canvas ??= document.createElement('canvas');
      this.canvas.width = w;
      this.canvas.height = h;
      const g = this.canvas.getContext('2d', { willReadFrequently: true });
      if (!g) return null;
      g.drawImage(v, 0, 0, w, h);
      const img = g.getImageData(0, 0, w, h);
      return jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' })?.data ?? null;
    };
  }
}
