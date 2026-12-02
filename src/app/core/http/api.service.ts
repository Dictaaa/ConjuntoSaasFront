import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

type Params = Record<string, string | number | boolean | null | undefined>;

/** Si el backend envuelve en { data }, lo desenvuelve; si no, devuelve el body tal cual. */
const unwrap = <T>(body: unknown): T =>
  (body && typeof body === 'object' && 'data' in body && Object.keys(body).length === 1
    ? (body as { data: T }).data
    : body) as T;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly base = environment.apiUrl;

  get<T>(path: string, params?: Params): Observable<T> {
    return this.http.get<unknown>(this.base + path, { params: this.toParams(params) }).pipe(map((b) => unwrap<T>(b)));
  }
  post<T>(path: string, body?: unknown): Observable<T> {
    return this.http.post<unknown>(this.base + path, body ?? {}).pipe(map((b) => unwrap<T>(b)));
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

  private toParams(p?: Params): HttpParams {
    let hp = new HttpParams();
    for (const [k, v] of Object.entries(p ?? {})) {
      if (v !== null && v !== undefined && v !== '') hp = hp.set(k, String(v));
    }
    return hp;
  }
}