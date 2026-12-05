import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { ACCESS_POINTS_SOURCE } from '../../../../shared/catalogs/relations';
import { DOCUMENT_TYPES, VISIT_TYPES } from '../../../../shared/catalogs/labels';
import { RelationSelectComponent } from '../../../../shared/crud/relation-select/relation-select.component';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { ResourceTab } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { CameraScannerComponent } from '../../components/camera-scanner/camera-scanner.component';

interface CheckedInVisit {
  id: string;
  visitType: string;
  vehiclePlate: string | null;
  companionsCount: number | null;
  unit?: { code: string } | null;
  visitor?: { fullName: string; documentType: string; documentNumber: string } | null;
}

type ScanResult =
  | { ok: true; visit: CheckedInVisit }
  | { ok: false; title: string; message: string };

type ScanMode = 'camera' | 'reader';
const MODE_KEY = 'gate.scanMode';
const HOLD_MS = 2500;

const DENIED_TITLES: Record<string, string> = {
  VISITOR_BLOCKED: 'Ingreso denegado',
  VISIT_EXPIRED: 'Autorización vencida',
  VISIT_NOT_YET_VALID: 'Aún no es la hora',
  ALREADY_CHECKED_IN: 'Ya está adentro',
  VISIT_NOT_ACTIVE: 'Visita no válida',
  NOT_FOUND: 'Código no encontrado',
};

/**
 * Ingreso con QR. Dos modos: la cámara del equipo (celular o tableta de portería) o un lector USB/Bluetooth, que
 * escribe el código y Enter en el campo (que conserva el foco); en ambos se puede digitar el código.
 * El modo elegido se recuerda en este equipo. El punto de acceso elegido se recuerda por conjunto en este equipo.
 */
@Component({
  selector: 'app-qr-check-in',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule, RouterLink, PageHeaderComponent, ResourceTabsComponent, RelationSelectComponent, CameraScannerComponent],
  templateUrl: './qr-check-in.page.html',
  styleUrl: './qr-check-in.page.scss',
})
export class QrCheckInPage {
  private readonly api = inject(ApiService);
  private readonly ctx = inject(ComplexContextService);

  /** Pestañas y ruta de visitas del área (vienen de la ruta). */
  readonly tabs = input<ResourceTab[]>([]);
  readonly visitsPath = input.required<string>();

  readonly source = ACCESS_POINTS_SOURCE;
  readonly visitTypes: Partial<Record<string, string>> = VISIT_TYPES;
  readonly docTypes: Partial<Record<string, string>> = DOCUMENT_TYPES;
  readonly code = new FormControl('', { nonNullable: true });
  readonly accessPoint = new FormControl<string | null>(this.storedPoint());
  readonly busy = signal(false);
  readonly result = signal<ScanResult | null>(null);
  readonly okVisit = computed(() => {
    const r = this.result();
    return r?.ok ? r.visit : null;
  });
  readonly failure = computed(() => {
    const r = this.result();
    return r && !r.ok ? r : null;
  });

  private readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');

  /** Cámara por defecto en celulares y tabletas; lector en computadores. */
  readonly mode = signal<ScanMode>(this.storedMode());
  /** Tras un resultado, la cámara espera un momento para que el portero lo vea antes de leer otro código. */
  readonly hold = signal(false);
  private holdTimer: ReturnType<typeof setTimeout> | undefined;

  setMode(m: ScanMode): void {
    this.mode.set(m);
    this.result.set(null);
    try { localStorage.setItem(MODE_KEY, m); } catch { /* sin storage */ }
    if (m === 'reader') this.refocus();
  }

  onScanned(code: string): void {
    if (this.busy() || this.hold()) return;
    this.code.setValue(code);
    this.submit();
  }

  private storedMode(): ScanMode {
    try {
      const m = localStorage.getItem(MODE_KEY);
      if (m === 'camera' || m === 'reader') return m;
    } catch { /* sin storage */ }
    return window.matchMedia?.('(pointer: coarse)').matches ? 'camera' : 'reader';
  }

  constructor() {
    this.accessPoint.valueChanges.subscribe((v) => this.storePoint(v));
  }

  submit(): void {
    const qrToken = this.code.value.trim();
    if (this.busy() || !qrToken) return;
    if (qrToken.length < 16) {
      return this.finish({ ok: false, title: 'Código incompleto', message: 'El código QR tiene al menos 16 caracteres. Vuelve a escanearlo.' });
    }
    this.busy.set(true);
    this.api.post<CheckedInVisit>('/visits/check-in-by-qr', { qrToken, accessPointId: this.accessPoint.value || null }).subscribe({
      next: (visit) => this.finish({ ok: true, visit }),
      error: (e) => {
        const code = isApiError(e) ? e.code ?? '' : '';
        const title = DENIED_TITLES[code] ?? (isApiError(e) && e.status === 404 ? DENIED_TITLES['NOT_FOUND'] : 'No se pudo registrar el ingreso');
        this.finish({ ok: false, title, message: isApiError(e) ? e.message : 'Revisa la conexión e intenta de nuevo.' });
      },
    });
  }

  private finish(r: ScanResult): void {
    this.busy.set(false);
    this.result.set(r);
    this.code.setValue('');
    if (this.mode() === 'camera') {
      clearTimeout(this.holdTimer);
      this.hold.set(true);
      this.holdTimer = setTimeout(() => this.hold.set(false), HOLD_MS);
      navigator.vibrate?.(r.ok ? 120 : [80, 60, 80]);
    } else {
      this.refocus();
    }
  }

  private refocus(): void {
    setTimeout(() => this.codeInput()?.nativeElement.focus());
  }

  private key(): string {
    return `gate.accessPoint.${this.ctx.access()?.complexId ?? ''}`;
  }

  private storedPoint(): string | null {
    try { return localStorage.getItem(this.key()); } catch { return null; }
  }

  private storePoint(v: string | null): void {
    try { if (v) localStorage.setItem(this.key(), v); else localStorage.removeItem(this.key()); } catch { /* sin storage */ }
  }
}
