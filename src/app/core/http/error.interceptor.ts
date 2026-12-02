import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../notifications/toast.service';
import { ApiError } from '../../shared/models/api-error';

export function toApiError(err: HttpErrorResponse): ApiError {
  if (err.status === 0) {
    return { status: 0, code: 'NETWORK', message: 'No hay conexión con el servidor. Revisa tu internet.' };
  }
  const e = err.error?.error;
  return {
    status: err.status,
    code: e?.code ?? 'UNKNOWN',
    message: e?.message ?? 'Ocurrió un error inesperado.',
    requestId: e?.requestId,
    details: e?.details,
  };
}

/** Debe ir PRIMERO en withInterceptors para ver el error final (ya con el refresh intentado). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  return next(req).pipe(
    catchError((err) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      const apiErr = toApiError(err);
      if (apiErr.status === 402) {
        apiErr.message = 'La suscripción no está vigente: el conjunto está en modo solo lectura. Contacta al administrador.';
      }
      // 400/401/404/409/423... los muestra el componente que hizo la llamada
      if (apiErr.status === 0 || apiErr.status >= 500 || apiErr.status === 402 || apiErr.status === 403 || apiErr.status === 429) {
        toast.error(apiErr.message);
      }
      return throwError(() => apiErr);
    }),
  );
};