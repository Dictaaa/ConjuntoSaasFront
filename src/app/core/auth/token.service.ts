import { Injectable } from '@angular/core';

const ACCESS = 'cj.access';
const REFRESH = 'cj.refresh';

/** Guarda los tokens. El backend devuelve el refresh en el body, por eso van en localStorage. */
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