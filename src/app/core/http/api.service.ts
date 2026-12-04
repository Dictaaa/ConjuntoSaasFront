import { HttpClient, HttpContext, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from '../../shared/models/page';
import { ListQuery, toListParams } from '../../shared/models/pagination';
import { SILENT_ERRORS } from './error.interceptor';

type Params = Record<string, string | number | boolean | null | undefined>;

/** Si el backend envuelve en { data }, lo desenvuelve; si no, devuelve el body tal cual. */
const unwrap = <T>(body: unknown): T =>
  (body && typeof body === 'object' && 'data' in body && Object.keys(body).length === 1
    ? (body as { data: T }).data
    : body) as T;

/** Normaliza un listado: `{ data, meta }` paginado, `{ data: [] }` o un arreglo plano. */
const toPage = <T>(body: unknown): Page<T> => {
  const b = body as { data?: unknown; meta?: Page<T>['meta'] } | unknown[] | null;
  const data = (Array.isArray(b) ? b : Array.isArray(b?.data) ? b.data : []) as T[];
  const meta = !Array.isArray(b) && b?.meta ? b.meta : { page: 1, limit: data.length, total: data.length, pages: data.length ? 1 : 0 };
  return { data, meta };
};

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly base = environment.apiUrl;

  /** silent: petición en segundo plano, sin avisos de error (ver SILENT_ERRORS). */
  get<T>(path: string, params?: Params, opts: { silent?: boolean } = {}): Observable<T> {
    const context = opts.silent ? new HttpContext().set(SILENT_ERRORS, true) : undefined;
    return this.http.get<unknown>(this.base + path, { params: this.toParams(params), context }).pipe(map((b) => unwrap<T>(b)));
  }
  /** GET de un listado paginado. Acepta un ListQuery (page/limit/sort/search/filtros) o parámetros sueltos. */
  list<T>(path: string, query?: ListQuery | Params): Observable<Page<T>> {
    const params = query && 'page' in query && 'limit' in query ? toListParams(query as ListQuery) : (query as Params | undefined);
    return this.http.get<unknown>(this.base + path, { params: this.toParams(params) }).pipe(map((b) => toPage<T>(b)));
  }
  post<T>(path: string, body?: unknown, opts: { silent?: boolean } = {}): Observable<T> {
    const context = opts.silent ? new HttpContext().set(SILENT_ERRORS, true) : undefined;
    return this.http.post<unknown>(this.base + path, body ?? {}, { context }).pipe(map((b) => unwrap<T>(b)));
  }
  put<T>(path: string, body?: unknown): Observable<T> {
    return this.http.put<unknown>(this.base + path, body ?? {}).pipe(map((b) => unwrap<T>(b)));
  }
  patch<T>(path: string, body?: unknown): Observable<T> {
    return this.http.patch<unknown>(this.base + path, body ?? {}).pipe(map((b) => unwrap<T>(b)));
  }
  delete<T>(path: string): Observable<T> {
    return this.http.delete<unknown>(this.base + path).pipe(map((b) => unwrap<T>(b)));
  }
  /** POST multipart (archivos). No fija Content-Type: el navegador agrega el boundary. */
  upload<T>(path: string, form: FormData): Observable<T> {
    return this.http.post<unknown>(this.base + path, form).pipe(map((b) => unwrap<T>(b)));
  }
  /** Sube un archivo como cuerpo binario (POST /files): tipo en Content-Type y nombre en X-File-Name. */
  uploadFile<T>(path: string, file: File): Observable<T> {
    const headers = { 'Content-Type': file.type || 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) };
    return this.http.post<unknown>(this.base + path, file, { headers }).pipe(map((b) => unwrap<T>(b)));
  }
  /** GET binario (PDF, Excel, CSV) con los headers, para leer el nombre del archivo. */
  blob(path: string, params?: Params): Observable<HttpResponse<Blob>> {
    return this.http.get(this.base + path, { params: this.toParams(params), responseType: 'blob', observe: 'response' });
  }

  private toParams(p?: Params): HttpParams {
    let hp = new HttpParams();
    for (const [k, v] of Object.entries(p ?? {})) {
      if (v !== null && v !== undefined && v !== '') hp = hp.set(k, String(v));
    }
    return hp;
  }
}
