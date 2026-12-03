import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { FileUploadComponent, fileSize } from '../../../../shared/crud/file-upload/file-upload.component';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { DownloadService } from '../../../../shared/services/download.service';
import { DOCUMENT_ACCEPT } from '../../documents.constants';

/**
 * Archivo del documento: ver en el navegador, descargar (si tiene permiso), subir una versión nueva e historial (administración).
 * El archivo se pide con HttpClient (lleva el token y el conjunto) y se abre como blob.
 */
@Component({
  selector: 'app-document-file-panel',
  standalone: true,
  imports: [ReactiveFormsModule, FileUploadComponent, DateTimePipe],
  template: `
    <section class="card">
      <header class="card-header head">
        <h2>Archivo</h2>
        @if (current(); as v) { <span class="muted">Versión {{ v.versionNumber }}</span> }
      </header>
      <div class="card-body">
        @if (current(); as v) {
          <div class="file">
            <span class="material-symbols-outlined" aria-hidden="true">description</span>
            <div class="grow">
              <strong>{{ v.file?.originalName }}</strong>
              <small class="muted">{{ size(v.file?.sizeBytes) }} · {{ v.createdAt | dateTime: 'date' }}</small>
            </div>
            <button type="button" class="btn btn-outline btn-sm" (click)="view()" [disabled]="busy()">
              <span class="material-symbols-outlined" aria-hidden="true">visibility</span>Ver
            </button>
            @if (row().can?.download) {
              <button type="button" class="btn btn-primary btn-sm" (click)="download()" [disabled]="busy()">
                <span class="material-symbols-outlined" aria-hidden="true">download</span>Descargar
              </button>
            }
          </div>
        } @else {
          <p class="muted">El documento aún no tiene archivo.</p>
        }

        @if (canUpload()) {
          <div class="upload">
            <h3>{{ current() ? 'Subir una versión nueva' : 'Subir el archivo' }}</h3>
            <app-file-upload [formControl]="file" [accept]="accept" [maxSizeMb]="20" />
            @if (file.value) {
              <input type="text" class="form-control" maxlength="1000" placeholder="Qué cambió (opcional)" [formControl]="notes" />
              <div class="actions">
                <button type="button" class="btn btn-primary" (click)="saveVersion()" [disabled]="busy()">{{ busy() ? 'Guardando…' : 'Guardar versión' }}</button>
              </div>
            }
          </div>
        }

        @if (history().length > 1) {
          <h3>Historial de versiones</h3>
          <ul class="items">
            @for (v of history(); track v.id) {
              <li>
                <span><strong>v{{ v.versionNumber }}</strong> · {{ v.file?.originalName }}@if (v.changeNotes) { · {{ v.changeNotes }} }</span>
                <span class="nowrap">
                  <small class="muted">{{ v.createdAt | dateTime: 'date' }}</small>
                  <button type="button" class="btn btn-sm btn-outline" (click)="view(v.id)" [disabled]="busy()">Ver</button>
                </span>
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-2); h2 { margin: 0; } }
    .muted { color: var(--c-muted); }
    .nowrap { white-space: nowrap; display: inline-flex; align-items: center; gap: var(--space-2); }
    .file { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
    .grow { flex: 1; min-width: 12rem; display: flex; flex-direction: column; }
    .upload { margin-top: var(--space-4); display: flex; flex-direction: column; gap: var(--space-2); h3 { margin: 0; font-size: 1rem; } }
    .actions { display: flex; justify-content: flex-end; }
    h3 { font-size: 1rem; margin: var(--space-4) 0 var(--space-2); }
    .items { list-style: none; margin: 0; padding: 0; li { display: flex; justify-content: space-between; gap: var(--space-2); padding: var(--space-2) 0; border-top: 1px solid var(--c-line); } }
  `,
})
export class DocumentFilePanelComponent {
  private readonly api = inject(ApiService);
  private readonly files = inject(DownloadService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly accept = DOCUMENT_ACCEPT;
  readonly busy = signal(false);
  readonly file = new FormControl<string | null>(null);
  readonly notes = new FormControl('', { nonNullable: true });

  readonly current = computed(() => this.row().currentVersion ?? null);
  readonly history = computed<any[]>(() => this.row().documentVersions ?? []);
  readonly canUpload = computed(() => this.perms.can('documents.update'));

  size = fileSize;

  /** Abre el archivo en otra pestaña. La pestaña se abre antes de pedirlo para que el navegador no la bloquee. */
  view(versionId?: string): void {
    const tab = window.open('', '_blank');
    this.busy.set(true);
    this.api.blob(`/documents/${this.row().id}/file`, { versionId }).subscribe({
      next: (res) => {
        this.busy.set(false);
        const url = URL.createObjectURL(res.body ?? new Blob());
        if (tab) tab.location.href = url;
        else window.location.assign(url);
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => {
        this.busy.set(false);
        tab?.close();
      },
    });
  }

  download(): void {
    this.busy.set(true);
    this.files.download(`/documents/${this.row().id}/file`, { download: true }, this.current()?.file?.originalName ?? 'documento').subscribe({
      next: () => this.busy.set(false),
      error: () => this.busy.set(false),
    });
  }

  saveVersion(): void {
    const fileId = this.file.value;
    if (!fileId) return;
    this.busy.set(true);
    this.api.post(`/documents/${this.row().id}/versions`, { fileId, changeNotes: this.notes.value.trim() || null }).subscribe({
      next: () => {
        this.busy.set(false);
        this.file.reset(null);
        this.notes.reset('');
        this.toast.success('Versión guardada');
        this.reload()();
      },
      error: () => this.busy.set(false),
    });
  }
}
