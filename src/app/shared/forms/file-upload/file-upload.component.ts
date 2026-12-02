import { Component, booleanAttribute, forwardRef, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatNumber } from '../../format/format';

/** Tamaño legible: 1536 → "1,5 KB". */
export const formatBytes = (n: number): string =>
  n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${formatNumber(n / 1024, 1)} KB` : `${formatNumber(n / 1024 ** 2, 1)} MB`;

/** ¿El archivo cumple el `accept` (".pdf,image/*")? */
export function matchesAccept(file: File, accept: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  return accept.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean).some((a) =>
    a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? file.type.startsWith(a.slice(0, -1)) : file.type === a,
  );
}

/**
 * Selector de archivos con arrastrar y soltar. Funciona como control de formulario
 * (valor: File, File[] o null) o suelto con (filesChange).
 *   <app-file-upload formControlName="attachment" accept=".pdf,image/*" [maxSizeMb]="10" />
 */
@Component({
  selector: 'app-file-upload',
  standalone: true,
  templateUrl: './file-upload.component.html',
  styleUrl: './file-upload.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FileUploadComponent), multi: true }],
})
export class FileUploadComponent implements ControlValueAccessor {
  readonly accept = input('');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly maxSizeMb = input(10);
  readonly maxFiles = input(10);
  readonly hint = input<string>();
  readonly inputId = input<string>();
  readonly filesChange = output<File[]>();

  readonly files = signal<File[]>([]);
  readonly rejected = signal<string[]>([]);
  readonly dragging = signal(false);
  readonly disabled = signal(false);
  readonly formatBytes = formatBytes;

  private onChange: (v: File | File[] | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: File | File[] | null): void {
    this.files.set(v ? (Array.isArray(v) ? v : [v]) : []);
    this.rejected.set([]);
  }
  registerOnChange(fn: (v: File | File[] | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  onPick(input: HTMLInputElement): void {
    this.add(Array.from(input.files ?? []));
    input.value = ''; // permite volver a elegir el mismo archivo
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    if (this.disabled()) return;
    this.add(Array.from(e.dataTransfer?.files ?? []));
  }

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    if (!this.disabled()) this.dragging.set(true);
  }

  remove(index: number): void {
    this.files.update((l) => l.filter((_, i) => i !== index));
    this.emit();
  }

  private add(incoming: File[]): void {
    if (!incoming.length) return;
    const maxBytes = this.maxSizeMb() * 1024 * 1024;
    const errors: string[] = [];
    const ok = incoming.filter((f) => {
      if (!matchesAccept(f, this.accept())) { errors.push(`${f.name}: tipo de archivo no permitido`); return false; }
      if (f.size > maxBytes) { errors.push(`${f.name}: supera ${this.maxSizeMb()} MB`); return false; }
      return true;
    });
    let next = this.multiple() ? [...this.files(), ...ok] : ok.slice(0, 1);
    if (next.length > this.maxFiles()) {
      errors.push(`Máximo ${this.maxFiles()} archivos`);
      next = next.slice(0, this.maxFiles());
    }
    this.rejected.set(errors);
    this.files.set(next);
    this.emit();
  }

  private emit(): void {
    const l = this.files();
    this.onChange(this.multiple() ? l : l[0] ?? null);
    this.onTouched();
    this.filesChange.emit(l);
  }
}
