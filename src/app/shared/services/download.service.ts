import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../core/http/api.service';

/** Nombre de archivo de un header Content-Disposition (admite filename*=UTF-8''…). */
export function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star) {
    try { return decodeURIComponent(star[1].trim().replace(/^"|"$/g, '')); } catch { /* sigue con filename= */ }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : null;
}

/**
 * Descargas autenticadas: un <a href> no lleva el token ni X-Complex-Id, así que el archivo
 * se pide por HttpClient (pasa por los interceptores) y se guarda desde el navegador.
 */
@Injectable({ providedIn: 'root' })
export class DownloadService {
  private readonly api = inject(ApiService);

  /** Descarga un archivo del backend. Devuelve el nombre con que se guardó. */
  download(path: string, params?: Record<string, string | number | boolean | null | undefined>, fallbackName = 'archivo'): Observable<string> {
    return this.api.blob(path, params).pipe(
      map((res) => {
        const name = filenameFromDisposition(res.headers.get('Content-Disposition')) ?? fallbackName;
        this.save(res.body ?? new Blob(), name);
        return name;
      }),
    );
  }

  /** Guarda un Blob generado en el navegador (CSV, PDF…). */
  save(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
