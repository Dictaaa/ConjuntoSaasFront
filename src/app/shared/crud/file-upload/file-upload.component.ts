import { Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { isApiError } from '../../models/api-error';

export interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

/** "12,5 MB" / "830 KB". */
export function fileSize(bytes: number | null | undefined): string {
  const b = Number(bytes) || 0;
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toLocaleString('es-CO', { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(b / 1024)).toLocaleString('es-CO')} KB`;
}

/** Revisa tamaño y tipo antes de subir; null si está bien. */
export function checkFile(file: { name: string; size: number; type: string }, maxSizeMb: number, accept = ''): string | null {
  if (!file.size) return 'El archivo está vacío';
  if (file.size > maxSizeMb * 1024 * 1024) return `El archivo pesa ${fileSize(file.size)}; el máximo es ${maxSizeMb} MB`;
  const rules = accept.split(',').map((r) => r.trim().toLowerCase()).filter(Boolean);
  if (!rules.length) return null;
  const name = file.name.toLowerCase(), type = (file.type || '').toLowerCase();
  const ok = rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
  return ok ? null : 'Tipo de archivo no permitido';
}

/**
 * Campo de archivo del motor: al elegir el archivo lo sube a POST /files y el control queda con su id.
 * Quitarlo deja el control vacío (el archivo subido queda sin usar en el almacenamiento).
 */
@Component({
  selector: 'app-file-upload',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FileUploadComponent), multi: true }],
  template: `
    @if (value()) {
      <div class="file">
        <span class="material-symbols-outlined" aria-hidden="true">description</span>
        <span class="name">{{ name() ?? 'Archivo cargado' }}</span>
        @if (size()) { <small class="muted">{{ size() }}</small> }
        <button type="button" class="btn btn-sm btn-outline" (click)="clear()" [disabled]="disabled()">Quitar</button>
      </div>
    } @else {
      <input type="file" class="form-control" [attr.id]="inputId()" [attr.accept]="accept() || null" [disabled]="disabled() || uploading()" (change)="pick($event)" />
      @if (uploading()) { <small class="muted">Subiendo…</small> }
    }
    @if (error(); as e) { <small class="error" role="alert">{{ e }}</small> }
  `,
  styles: `
    :host { display: block; }
    .file { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2); border: 1px solid var(--c-line); border-radius: var(--radius-sm); }
    .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .muted { color: var(--c-muted); }
    .error { color: var(--c-danger, #b42318); display: block; margin-top: var(--space-1); }
  `,
})
export class FileUploadComponent implements ControlValueAccessor {
  private readonly api = inject(ApiService);

  readonly inputId = input<string>('');
  readonly accept = input('');
  readonly maxSizeMb = input(20);

  readonly value = signal<string | null>(null);
  readonly name = signal<string | null>(null);
  readonly size = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);
  readonly disabled = signal(false);

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' && v ? v : null);
    if (!this.value()) { this.name.set(null); this.size.set(null); }
  }
  registerOnChange(fn: (v: string | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  pick(ev: Event): void {
    const el = ev.target as HTMLInputElement;
    const file = el.files?.[0];
    this.onTouched();
    if (!file) return;
    const problem = checkFile(file, this.maxSizeMb(), this.accept());
    if (problem) { this.error.set(problem); el.value = ''; return; }
    this.error.set(null);
    this.uploading.set(true);
    this.api.uploadFile<UploadedFile>('/files', file).subscribe({
      next: (f) => {
        this.uploading.set(false);
        this.value.set(f.id);
        this.name.set(f.originalName);
        this.size.set(fileSize(f.sizeBytes));
        this.onChange(f.id);
      },
      error: (e: unknown) => {
        this.uploading.set(false);
        el.value = '';
        this.error.set(isApiError(e) && e.status > 0 && e.status < 500 ? e.message : 'No se pudo subir el archivo');
      },
    });
  }

  clear(): void {
    this.value.set(null);
    this.name.set(null);
    this.size.set(null);
    this.onChange(null);
  }
}
