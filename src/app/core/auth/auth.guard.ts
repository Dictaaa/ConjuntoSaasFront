import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { ComplexContextService } from '../context/complex-context.service';
import { AuthService } from './auth.service';

/** Solo exige sesión (ej.: pantalla de selección de conjunto). */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(AuthService)
    .loadSession()
    .pipe(map((ok) => ok || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })));
};

/** Sesión + conjunto activo. Úsalo en admin/portal/gate. */
export const complexGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const ctx = inject(ComplexContextService);
  return inject(AuthService)
    .loadSession()
    .pipe(
      map((ok) => {
        if (!ok) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
        return ctx.active() ? true : router.createUrlTree(['/seleccionar-conjunto']);
      }),
    );
};