import { ResourceConfig } from '../../shared/crud/resource.models';
import { PermissionDef, groupCatalog, moduleState, overridesFrom, sameCodes, toggleModule, togglePermission } from './components/permission-matrix/permission-matrix';
import { PEOPLE_ROUTES } from './people.routes';
import { ROLES_RESOURCE, USERS_RESOURCE, memberName, memberStatus } from './people.resources';

const action = (res: ResourceConfig, key: string) => res.actions!.find((a) => a.key === key)!;
const visible = (res: ResourceConfig, key: string, row: any) => action(res, key).visible!(row);
const perm = (code: string, assignable = true): PermissionDef => {
  const [module, action] = code.split('.');
  return { code, module, action, assignable };
};

const CATALOG = [
  perm('pqrs.view'), perm('pqrs.create'), perm('pqrs.assign'), perm('pqrs.delete', false),
  perm('users.view'), perm('users.invite'),
  perm('zzz.view'),
];

describe('Matriz de permisos', () => {
  const rows = groupCatalog(CATALOG);
  const pqrs = rows.find((r) => r.module === 'pqrs')!;

  it('agrupa por módulo en el orden del catálogo, con las acciones básicas en columnas y las especiales aparte', () => {
    expect(rows.map((r) => r.module)).toEqual(['users', 'pqrs', 'zzz']); // usuarios va primero; los desconocidos al final
    expect(pqrs.label).toBe('PQRS');
    expect(pqrs.basic.map((p) => p?.action ?? null)).toEqual(['view', 'create', null, 'delete', null]);
    expect(pqrs.special.map((p) => p.code)).toEqual(['pqrs.assign']);
  });

  it('marcar una acción marca "ver"; quitar "ver" quita todo el módulo', () => {
    expect(togglePermission([], pqrs, pqrs.basic[1]!, true)).toEqual(['pqrs.create', 'pqrs.view']);
    expect(togglePermission(['pqrs.create', 'pqrs.view', 'users.view'], pqrs, pqrs.basic[0]!, false)).toEqual(['users.view']);
  });

  it('marcar todo el módulo solo agrega lo que el usuario puede conceder', () => {
    const all = toggleModule([], pqrs, true);
    expect(all).toEqual(['pqrs.assign', 'pqrs.create', 'pqrs.view']);
    expect(moduleState(new Set(all), pqrs)).toBe('some');
    expect(toggleModule([...all, 'pqrs.delete'], pqrs, false)).toEqual([]);
  });

  it('excepciones del usuario respecto a su rol', () => {
    expect(overridesFrom(['pqrs.view', 'pqrs.create'], ['pqrs.view', 'users.view'])).toEqual({ grant: ['users.view'], revoke: ['pqrs.create'] });
    expect(overridesFrom(['a.view'], ['a.view'])).toEqual({ grant: [], revoke: [] });
    expect(sameCodes(['a', 'b'], ['b', 'a'])).toBeTrue();
    expect(sameCodes(['a'], ['a', 'b'])).toBeFalse();
  });
});

describe('Usuarios del conjunto', () => {
  const invited = { id: 'm1', status: 'active', isSelf: false, user: { status: 'pending', email: 'ana@x.co', firstName: 'Ana' }, role: { name: 'Vigilante' } };
  const active = { ...invited, user: { ...invited.user, status: 'active', lastName: 'Ruiz' } };

  it('muestra "Sin activar" al invitado que no ha creado su contraseña', () => {
    expect(memberStatus(invited)).toBe('pending');
    expect(memberStatus(active)).toBe('active');
    expect(memberStatus({ ...invited, status: 'revoked' })).toBe('revoked');
    expect(memberName(active)).toBe('Ana Ruiz');
    expect(memberName({ user: { email: 'x@y.co' } })).toBe('x@y.co');
  });

  it('acciones según el estado; nadie se modifica a sí mismo', () => {
    expect(visible(USERS_RESOURCE, 'resend', invited)).toBeTrue();
    expect(visible(USERS_RESOURCE, 'resend', active)).toBeFalse();
    expect(visible(USERS_RESOURCE, 'suspend', active)).toBeTrue();
    expect(visible(USERS_RESOURCE, 'reactivate', { ...active, status: 'suspended' })).toBeTrue();
    expect(visible(USERS_RESOURCE, 'revoke', { ...active, isSelf: true })).toBeFalse();
    expect(visible(USERS_RESOURCE, 'revoke', { ...active, status: 'revoked' })).toBeFalse();
    expect((USERS_RESOURCE.editable as (r: any) => boolean)({ ...active, isSelf: true })).toBeFalse();
    expect(USERS_RESOURCE.deletable).toBeFalse();
    expect(action(USERS_RESOURCE, 'revoke').request!(active, {}).method).toBe('delete');
  });

  it('invitar: basta users.invite; al editar solo cambia el acceso y los vacíos se envían como null', () => {
    expect(USERS_RESOURCE.permissions!.create).toEqual(['users.invite', 'users.create']);
    expect(USERS_RESOURCE.editForm!.flatMap((s) => s.fields).map((f) => f.key)).toEqual(['roleId', 'personId', 'validUntil']);
    expect(USERS_RESOURCE.toPayload!({ roleId: 'r1', personId: '', validUntil: undefined }, 'edit')).toEqual({ roleId: 'r1', personId: null, validUntil: null });
  });
});

describe('Roles', () => {
  it('solo los roles propios del conjunto se editan; se eliminan si nadie los tiene', () => {
    const editable = ROLES_RESOURCE.editable as (r: any) => boolean;
    const deletable = ROLES_RESOURCE.deletable as (r: any) => boolean;
    expect(editable({ isSystem: true, editable: false })).toBeFalse();
    expect(editable({ editable: true })).toBeTrue();
    expect(deletable({ editable: true, memberCount: 2 })).toBeFalse();
    expect(deletable({ editable: true, memberCount: 0 })).toBeTrue();
  });

  it('duplicar crea un rol nuevo con los mismos permisos', () => {
    const dup = action(ROLES_RESOURCE, 'duplicate');
    const row = { id: 'r1', name: 'Vigilante', description: null, permissions: ['visitors.view', 'visitors.check_in'] };
    expect(dup.initial!(row)).toEqual({ name: 'Vigilante (copia)', description: '' });
    expect(dup.request!(row, { name: 'Vigilante nocturno', description: '' })).toEqual({
      method: 'post', path: '/roles', body: { name: 'Vigilante nocturno', description: null, permissions: ['visitors.view', 'visitors.check_in'] },
    });
  });

  it('rutas: usuarios y roles salen del motor CRUD, antes que el detalle de personas', () => {
    const paths = PEOPLE_ROUTES.map((r) => r.path);
    expect(paths.slice(0, 2)).toEqual(['usuarios', 'roles']);
    expect(PEOPLE_ROUTES[0].children!.map((c) => c.path)).toEqual(['', 'nuevo', ':id', ':id/editar']);
    expect(PEOPLE_ROUTES[0].children![1].data!['permission']).toEqual(['users.invite', 'users.create']);
  });
});
