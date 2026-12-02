import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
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

const DENIED_TITLES: Record<string, string> = {
  VISITOR_BLOCKED: 'Ingreso denegado',
  VISIT_EXPIRED: 'Autorización vencida',
  VISIT_NOT_YET_VALID: 'Aún no es la hora',
  ALREADY_CHECKED_IN: 'Ya está adentro',
  VISIT_NOT_ACTIVE: 'Visita no válida',
  NOT_FOUND: 'Código no encontrado',
};

/**
 * Ingreso con QR. Funciona con lectores USB/Bluetooth (escriben el código y Enter en el campo, que siempre
 * conserva el foco) y con digitación manual. El punto de acceso elegido se recuerda por conjunto en este equipo.
 */
@Component({
  selector: 'app-qr-check-in',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, ResourceTabsComponent, RelationSelectComponent],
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

  constructor() {
    this.accessPoint.valueChanges.subscribe((v) => this.storePoint(v));
  }

  submit(): void {
    const qrToken = this.code.value.trim();
    if (this.busy() || !qrToken) return;
    if (qrToken.length < 16) {
      this.result.set({ ok: false, title: 'Código incompleto', message: 'El código QR tiene al menos 16 caracteres. Vuelve a escanearlo.' });
      return this.refocus();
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
    this.refocus();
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
