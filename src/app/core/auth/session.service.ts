import { Injectable, computed, signal } from '@angular/core';
import { Membership } from '../../shared/models/membership';
import { User } from '../../shared/models/user';

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly user = signal<User | null>(null);
  readonly memberships = signal<Membership[]>([]);

  readonly isAuthenticated = computed(() => !!this.user());
  readonly fullName = computed(() => {
    const u = this.user();
    return u ? `${u.firstName} ${u.lastName}`.trim() : '';
  });

  set(user: User, memberships: Membership[]): void {
    this.user.set(user);
    this.memberships.set(memberships);
  }

  clear(): void {
    this.user.set(null);
    this.memberships.set([]);
  }
}