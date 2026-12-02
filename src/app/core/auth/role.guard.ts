import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ComplexContextService } from '../context/complex-context.service';
import { SessionService } from './session.service';

/** Uso: { path: 'admin', canActivate: [complexGuard, roleGuard], data: { roles: ['admin'] } } */
export const roleGuard: CanActivateFn = (route) => {
  const roles = (route.data['roles'] as string[] | undefined) ?? [];
  const role = inject(ComplexContextService).active()?.roleCode;
  const isPlatform = inject(SessionService).user()?.isPlatformAdmin;
  if (isPlatform || roles.length === 0 || (role && roles.includes(role))) return true;
  return inject(Router).createUrlTree(['/']);
};