import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { ComplexContextService } from '../context/complex-context.service';
import { PermissionsService } from '../context/permissions.service';
import { PlanFeaturesService } from '../context/plan-features.service';
import { ToastService } from '../notifications/toast.service';
import { isApiError } from '../../shared/models/api-error';
import { PermissionRequirement } from '../../shared/models/permission';
import { FeatureKey } from '../../shared/models/plan-feature';
import { AuthService, CHANGE_PASSWORD_URL } from './auth.service';
import { SessionService } from './session.service';
import { Area, areaForRole } from './roles';

/**
 * Los guards de UNA ruta corren en paralelo en Angular, por eso cada área usa un solo guard que hace todo
 * en orden. Los de rutas hijas (permissionGuard) sí corren después del padre.
 */

const toLogin = (router: Router, url: string): UrlTree => router.createUrlTree(['/login'], { queryParams: { returnUrl: url } });

/** Si el usuario debe cambiar la contraseña, lo manda a esa pantalla (salvo que ya esté ahí). */
const passwordRedirect = (router: Router, session: SessionService, url: string): UrlTree | null =>
  session.user()?.mustChangePassword && !url.startsWith(CHANGE_PASSWORD_URL) ? router.createUrlTree([CHANGE_PASSWORD_URL]) : null;

/** Solo exige sesión (ej.: selección de conjunto, cambio de contraseña). */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const session = inject(SessionService);
  return inject(AuthService)
    .loadSession()
    .pipe(map((ok) => (ok ? passwordRedirect(router, session, state.url) ?? true : toLogin(router, state.url))));
};

/**
 * Área privada (admin/portal/gate): sesión → contraseña al día → conjunto activo → rol del área → contexto de acceso.
 * Si el rol pertenece a otra área lo manda a la suya.
 */
export const areaGuard = (area: Area): CanActivateFn => (_route, state) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const session = inject(SessionService);
  const ctx = inject(ComplexContextService);
  const toast = inject(ToastService);

  return auth.loadSession().pipe(
    switchMap((ok): Observable<boolean | UrlTree> => {
      if (!ok) return of(toLogin(router, state.url));
      const pwd = passwordRedirect(router, session, state.url);
      if (pwd) return of(pwd);

      const m = ctx.active();
      if (!m) return of(router.createUrlTree(['/seleccionar-conjunto']));
      if (!session.user()?.isPlatformAdmin && areaForRole(m.roleCode) !== area) return of(router.parseUrl(auth.landingRoute()));

      return ctx.loadAccess().pipe(
        map(() => true),
        catchError((e: unknown) => {
          // 401: el interceptor ya cerró la sesión y navega al login
          if (isApiError(e) && e.status === 401) return of(false);
          // 403/404: ya no pertenece al conjunto, o el conjunto está inactivo/no existe (el 403 ya lo mostró el interceptor)
          if (isApiError(e) && (e.status === 403 || e.status === 404)) {
            if (e.status === 404) toast.error(e.message);
            ctx.clear();
          }
          return of(router.createUrlTree(['/seleccionar-conjunto']));
        }),
      );
    }),
  );
};

/** Consola de la plataforma: solo superadministradores. */
export const platformGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const session = inject(SessionService);
  return auth.loadSession().pipe(
    map((ok) => {
      if (!ok) return toLogin(router, state.url);
      const pwd = passwordRedirect(router, session, state.url);
      if (pwd) return pwd;
      return session.user()?.isPlatformAdmin ? true : router.parseUrl(auth.landingRoute());
    }),
  );
};

/**
 * Para canActivateChild de un área: revisa `data.permission` (con varios basta uno) y `data.feature` (plan).
 * Uso: { path: 'nomina', data: { permission: 'payroll.view', feature: 'payroll' }, ... }
 * Si no cumple, avisa y vuelve al inicio del área.
 */
export const permissionGuard: CanActivateChildFn = (route, state) => {
  const required = route.data['permission'] as PermissionRequirement | undefined;
  const feature = route.data['feature'] as FeatureKey | undefined;
  const plan = inject(PlanFeaturesService);

  const planOk = plan.enabled(feature);
  if (planOk && inject(PermissionsService).can(required)) return true;

  inject(ToastService).error(planOk ? 'No tienes permiso para entrar a esta sección.' : 'Tu plan no incluye esta funcionalidad.');
  const areaRoot = '/' + (state.url.split(/[/?#]/)[1] ?? '');
  return inject(Router).createUrlTree([areaRoot]);
};
