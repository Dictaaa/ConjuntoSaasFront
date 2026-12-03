import { Component } from '@angular/core';
import { Membership } from '../shared/models/membership';
import { User } from '../shared/models/user';

/** Utilidades para las pruebas del núcleo (no se usan en la app). */
@Component({ standalone: true, template: '' })
export class BlankComponent {}

/** Rutas comodín: las navegaciones de los servicios (login, expirar) no fallan en las pruebas. */
export const TEST_ROUTES = [{ path: '**', component: BlankComponent }];

export const testUser = (p: Partial<User> = {}): User => ({
  id: 'u1', email: 'ana@x.co', firstName: 'Ana', lastName: 'Gómez', isPlatformAdmin: false, mustChangePassword: false, ...p,
} as User);

export const testMembership = (roleCode: string, complexId = 'c1'): Membership => ({
  membershipId: `m-${roleCode}`, roleCode, roleName: roleCode, scope: 'complex', isDefault: false,
  complex: { id: complexId, name: 'Torres del Mar', slug: 'torres' }, company: null,
});

/** Espera a que terminen las promesas pendientes (p. ej. el candado de refresh). */
export const flushPromises = () => new Promise<void>((r) => setTimeout(r, 0));
