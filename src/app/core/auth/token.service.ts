import { Injectable } from '@angular/core';

export const ACCESS_KEY = 'cj.access';
export const REFRESH_KEY = 'cj.refresh';
const ACCESS = ACCESS_KEY;
const REFRESH = REFRESH_KEY;
const REFRESH_LOCK = 'cj.refresh-lock';

/**
 * Ejecuta fn con un candado compartido entre pestañas (Web Locks API). El backend rota el refresh token y trata la
 * reutilización de uno viejo como robo (revoca TODAS las sesiones): dos pestañas no deben refrescar a la vez.
 * Sin soporte del navegador, ejecuta fn directamente.
 */
export function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = (globalThis.navigator as Navigator | undefined)?.locks;
  return locks?.request ? (locks.request(REFRESH_LOCK, fn) as Promise<T>) : fn();
}

/**
 * Guarda los tokens. El backend devuelve el refresh en el body, por eso van en localStorage (compartido entre pestañas:
 * ver withRefreshLock). Riesgo conocido: un XSS podría leerlos; la alternativa es el refresh en cookie httpOnly.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  get access(): string | null { return this.read(ACCESS); }
  get refresh(): string | null { return this.read(REFRESH); }

  set(t: { accessToken: string; refreshToken: string }): void {
    this.write(ACCESS, t.accessToken);
    this.write(REFRESH, t.refreshToken);
  }

  clear(): void {
    try { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); } catch { /* sin storage */ }
  }

  private read(k: string): string | null {
    try { return localStorage.getItem(k); } catch { return null; }
  }
  private write(k: string, v: string): void {
    try { localStorage.setItem(k, v); } catch { /* sin storage */ }
  }
}