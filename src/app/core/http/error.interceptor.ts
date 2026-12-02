import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, from, of, switchMap, throwError } from 'rxjs';
import { ToastService } from '../notifications/toast.service';
import { ApiError } from '../../shared/models/api-error';

export function toApiError(err: HttpErrorResponse, body: unknown = err.error): ApiError {
  if (err.status === 0) {
    return { status: 0, code: 'NETWORK', message: 'No hay conexión con el servidor. Revisa tu internet.' };
  }
  const e = (body as { error?: Partial<ApiError> } | null)?.error;
  return {
    status: err.status,
    code: e?.code ?? 'UNKNOWN',
    message: e?.message ?? 'Ocurrió un error inesperado.',
    requestId: e?.requestId,
    details: e?.details,
  };
}

/** En descargas (responseType 'blob') el JSON de error llega como Blob: hay que leerlo. */
function readBody(err: HttpErrorResponse): Observable<unknown> {
  if (!(err.error instanceof Blob) || !err.error.type.includes('json')) return of(err.error);
  return from(err.error.text().then((t) => { try { return JSON.parse(t); } catch { return null; } }));
}

/** Petición en segundo plano (ej. contador de notificaciones): sus errores no muestran avisos. */
export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);

/** Debe ir PRIMERO en withInterceptors para ver el error final (ya con el refresh intentado). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  return next(req).pipe(
    catchError((err) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      return readBody(err).pipe(
        switchMap((body) => {
          const apiErr = toApiError(err, body);
          if (apiErr.status === 402) {
            apiErr.message = 'La suscripción no está vigente: el conjunto está en modo solo lectura. Contacta al administrador.';
          }
          // 400/401/404/409/423... los muestra el componente que hizo la llamada
          if (!req.context.get(SILENT_ERRORS) && (apiErr.status === 0 || apiErr.status >= 500 || apiErr.status === 402 || apiErr.status === 403 || apiErr.status === 429)) {
            toast.error(apiErr.message);
          }
          return throwError(() => apiErr);
        }),
      );
    }),
  );
};
