import { areaForRole } from './roles';

describe('areaForRole', () => {
  it('manda residentes y propietarios al portal', () => {
    expect(areaForRole('resident')).toBe('portal');
    expect(areaForRole('owner')).toBe('portal');
  });

  it('manda vigilantes y recepcionistas a portería', () => {
    expect(areaForRole('security_guard')).toBe('gate');
    expect(areaForRole('receptionist')).toBe('gate');
  });

  it('manda administración, roles desconocidos o vacíos a /admin', () => {
    expect(areaForRole('complex_admin')).toBe('admin');
    expect(areaForRole('accountant')).toBe('admin');
    expect(areaForRole('rol_personalizado')).toBe('admin');
    expect(areaForRole(null)).toBe('admin');
  });
});
