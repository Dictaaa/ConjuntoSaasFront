import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';
import { ApiService } from '../http/api.service';
import { ComplexContextService } from '../context/complex-context.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { AuthTokens, LoginRequest, LoginResponse, MeResponse } from './auth.models';

/**
 * Pantalla de inicio por role_code (tabla `roles` del backend). Lo no listado cae en /admin:
 * complex_admin, company_admin, council_member, accountant.
 * Pendiente de definir: employee y provider (por ahora van a /admin).
 */
const ROLE_HOME: Record<string, string> = {
  resident: '/portal',
  owner: '/portal',
  security_guard: '/gate',
  receptionist: '/gate',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly tokens = inject(TokenService);
  private readonly session = inject(SessionService);
  private readonly ctx = inject(ComplexContextService);
  private readonly router = inject(Router);

  /** Refresh en vuelo: el backend rota el token, así que NUNCA deben ir dos refresh a la vez. */
  private inflight: Observable<string> | null = null;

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

  refresh(): Observable<string> {
    const rt = this.tokens.refresh;
    if (!rt) return throwError(() => new Error('NO_REFRESH_TOKEN'));
    if (!this.inflight) {
      this.inflight = this.api.post<AuthTokens>('/auth/refresh', { refreshToken: rt }).pipe(
        tap((t) => this.tokens.set(t)),
        map((t) => t.accessToken),
        finalize(() => (this.inflight = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.inflight;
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
      catchError(() => {
        this.clearLocal();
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

  // ---------- Navegación post-login ----------
  landingRoute(): string {
    const m = this.ctx.active();
    if (m) return ROLE_HOME[m.roleCode] ?? '/admin';
    if (this.ctx.complexMemberships().length === 0 && this.session.user()?.isPlatformAdmin) return '/platform';
    return '/seleccionar-conjunto';
  }

  private clearLocal(): void {
    this.tokens.clear();
    this.session.clear();
    this.ctx.clear();
  }
}