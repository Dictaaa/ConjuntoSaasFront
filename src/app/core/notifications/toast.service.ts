import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; type: 'success' | 'error' | 'info'; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly items = signal<Toast[]>([]);
  private seq = 0;

  success(message: string): void { this.show('success', message); }
  error(message: string): void { this.show('error', message, 6000); }
  info(message: string): void { this.show('info', message); }

  dismiss(id: number): void { this.items.update((l) => l.filter((t) => t.id !== id)); }

  private show(type: Toast['type'], message: string, ms = 4000): void {
    const id = ++this.seq;
    this.items.update((l) => [...l.slice(-3), { id, type, message }]);
    setTimeout(() => this.dismiss(id), ms);
  }
}