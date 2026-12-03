import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, defer, finalize, firstValueFrom, map, of, shareReplay, tap, throwError } from 'rxjs';
import { ApiService } from '../http/api.service';
import { ComplexContextService } from '../context/complex-context.service';
import { SessionService } from './session.service';
import { REFRESH_KEY, TokenService, withRefreshLock } from './token.service';
import { AuthTokens, LoginRequest, LoginResponse, MeResponse } from './auth.models';
import { areaForRole } from './roles';
import { isApiError } from '../../shared/models/api-error';

export const CHANGE_PASSWORD_URL = '/cambiar-contrasena';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly tokens = inject(TokenService);
  private readonly session = inject(SessionService);
  private readonly ctx = inject(ComplexContextService);
  private readonly router = inject(Router);

  /** Refresh en vuelo: el backend rota el token, así que NUNCA deben ir dos refresh a la vez. */
  private inflight: Observable<string> | null = null;

  constructor() {
    this.watchOtherTabs();
  }

  // ---------- Sesión ----------
  login(body: LoginRequest): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('/auth/login', body).pipe(
      tap((r) => {
        this.tokens.set(r);
        this.session.set(r.user, r.memberships);
        this.ctx.autoSelect();
      }),
    );
  }

  /**
   * Renueva el access token. Una sola vez a la vez en esta pestaña (inflight) y entre pestañas (withRefreshLock): dentro
   * del candado se vuelve a leer el refresh guardado; si otra pestaña ya lo rotó, se usan sus tokens sin llamar al backend.
   */
  refresh(): Observable<string> {
    const seen = this.tokens.refresh;
    if (!seen) return throwError(() => new Error('NO_REFRESH_TOKEN'));
    if (!this.inflight) {
      this.inflight = defer(() => withRefreshLock(async () => {
        const current = this.tokens.refresh;
        if (!current) throw new Error('NO_REFRESH_TOKEN');
        const access = this.tokens.access;
        if (current !== seen && access) return access;
        const t = await firstValueFrom(this.api.post<AuthTokens>('/auth/refresh', { refreshToken: current }));
        this.tokens.set(t);
        return t.accessToken;
      })).pipe(
        finalize(() => (this.inflight = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.inflight;
  }

  /** Si otra pestaña cierra la sesión (borra el refresh), esta también sale. */
  private watchOtherTabs(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('storage', (e) => {
      if (e.key === REFRESH_KEY && !e.newValue && this.session.isAuthenticated()) {
        this.clearLocal();
        this.router.navigate(['/login']);
      }
    });
  }

  /** Para los guards: recupera la sesión al recargar la página. */
  loadSession(): Observable<boolean> {
    if (this.session.isAuthenticated()) return of(true);
    if (!this.tokens.access && !this.tokens.refresh) return of(false);
    return this.api.get<MeResponse>('/auth/me').pipe(
      tap((r) => {
        this.session.set(r.user, r.memberships);
        this.ctx.autoSelect();
      }),
      map(() => true),
      catchError((e: unknown) => {
        // Sin conexión con el servidor: no borres los tokens, la sesión puede seguir siendo válida
        if (!(isApiError(e) && e.status === 0)) this.clearLocal();
        return of(false);
      }),
    );
  }

  logout(): void {
    const refreshToken = this.tokens.refresh;
    if (refreshToken) this.api.post('/auth/logout', { refreshToken }).pipe(catchError(() => of(null))).subscribe();
    this.clearLocal();
    this.router.navigate(['/login']);
  }

  /** Sesión vencida o comprometida: limpia y manda al login recordando dónde estaba. */
  expire(): void {
    this.clearLocal();
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  // ---------- Contraseña ----------
  forgotPassword(email: string): Observable<unknown> {
    return this.api.post('/auth/forgot-password', { email });
  }
  resetPassword(token: string, newPassword: string): Observable<unknown> {
    return this.api.post('/auth/reset-password', { token, newPassword });
  }

  /** El backend conserva esta sesión y cierra las demás. */
  changePassword(currentPassword: string, newPassword: string): Observable<unknown> {
    return this.api.post('/auth/change-password', { currentPassword, newPassword }).pipe(
      tap(() => this.session.user.update((u) => (u ? { ...u, mustChangePassword: false } : u))),
    );
  }

  // ---------- Navegación post-login ----------
  landingRoute(): string {
    if (this.session.user()?.mustChangePassword) return CHANGE_PASSWORD_URL;
    const m = this.ctx.active();
    if (m) return '/' + areaForRole(m.roleCode);
    if (this.ctx.complexMemberships().length === 0 && this.session.user()?.isPlatformAdmin) return '/platform';
    return '/seleccionar-conjunto';
  }

  private clearLocal(): void {
    this.tokens.clear();
    this.session.clear();
    this.ctx.clear();
  }
}