import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { TokenService } from '../auth/token.service';

const PUBLIC = ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/forgot-password', '/auth/reset-password'];
/** 401 "de negocio": no significan token vencido, no hay que refrescar. */
const BUSINESS_401 = ['INVALID_CREDENTIALS', 'INVALID_MFA_CODE', 'MFA_REQUIRED'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl) || PUBLIC.some((p) => req.url.endsWith(p))) return next(req);

  const tokens = inject(TokenService);
  const auth = inject(AuthService);
  const withToken = (t: string | null) => (t ? req.clone({ setHeaders: { Authorization: `Bearer ${t}` } }) : req);

  const sent = tokens.access;
  return next(withToken(sent)).pipe(
    catchError((err) => {
      const code = err instanceof HttpErrorResponse ? err.error?.error?.code : null;
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || BUSINESS_401.includes(code) || !tokens.refresh) {
        return throwError(() => err);
      }
      // Otra pestaña (u otra petición) ya renovó el token mientras esta iba en camino: reintenta con el nuevo.
      const latest = tokens.access;
      if (latest && latest !== sent) return next(withToken(latest));
      return auth.refresh().pipe(
        catchError((e) => {
          auth.expire();
          return throwError(() => e);
        }),
        switchMap((t) => next(withToken(t))),
      );
    }),
  );
};