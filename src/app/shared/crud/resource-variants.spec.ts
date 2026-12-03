import { MY_UNITS_SOURCE, UNITS_SOURCE } from '../catalogs/relations';
import { MY_RESERVATIONS_RESOURCE, MY_VISITS_RESOURCE } from '../../features/portal/portal.routes';
import { ResourceConfig } from './resource.models';
import { residentVariant } from './resource-variants';

const base: ResourceConfig = {
  endpoint: '/things',
  permission: 'things',
  labels: { singular: 'cosa', plural: 'Cosas', withArticle: 'la cosa', create: 'Nueva cosa' },
  icon: 'x',
  basePath: '/admin/cosas',
  tabs: [{ label: 'Cosas', link: '/admin/cosas' }],
  columns: [],
  filters: [
    { key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE },
    { key: 'status', label: 'Estado', type: 'select', options: [] },
  ],
  form: [{ title: 'A', fields: [{ key: 'unitId', label: 'Inmueble', type: 'relation', relation: UNITS_SOURCE }, { key: 'list', label: 'L', type: 'array', itemFields: [{ key: 'unitId', label: 'I', type: 'relation', relation: UNITS_SOURCE }] }] }],
  actions: [{ key: 'move', label: 'Mover', scope: 'row', permission: 'things.update', form: (r: any) => [{ title: r.id, fields: [{ key: 'unitId', label: 'Destino', type: 'relation', relation: UNITS_SOURCE }] }] }],
  title: (r) => r.id,
};

describe('residentVariant', () => {
  const v = residentVariant(base, { basePath: '/portal/cosas', swaps: { unitId: MY_UNITS_SOURCE }, labels: { plural: 'Mis cosas' }, dropFilters: ['status'] });

  it('cambia la ruta, quita las pestañas y ajusta las etiquetas', () => {
    expect(v.basePath).toBe('/portal/cosas');
    expect(v.tabs).toEqual([]);
    expect(v.labels.plural).toBe('Mis cosas');
    expect(v.labels.singular).toBe('cosa');
  });

  it('reemplaza la relación en formularios, sub-campos, filtros y formularios de acciones', () => {
    expect(v.form[0].fields[0].relation).toBe(MY_UNITS_SOURCE);
    expect(v.form[0].fields[1].itemFields![0].relation).toBe(MY_UNITS_SOURCE);
    expect(v.filters!.map((f) => f.key)).toEqual(['unitId']);
    expect(v.filters![0].relation).toBe(MY_UNITS_SOURCE);
    const f = v.actions![0].form as (r: any) => any[];
    expect(f({ id: '1' })[0].fields[0].relation).toBe(MY_UNITS_SOURCE);
    expect(base.form[0].fields[0].relation).toBe(UNITS_SOURCE); // el original no cambia
  });

  it('visitas y reservas del portal usan las viviendas del residente', () => {
    const unitField = (r: ResourceConfig) => r.form.flatMap((s) => s.fields).find((x) => x.key === 'unitId')!;
    expect(unitField(MY_VISITS_RESOURCE).relation).toBe(MY_UNITS_SOURCE);
    expect(unitField(MY_RESERVATIONS_RESOURCE).relation).toBe(MY_UNITS_SOURCE);
    expect(MY_VISITS_RESOURCE.basePath).toBe('/portal/visitantes');
    expect(MY_RESERVATIONS_RESOURCE.tabs).toEqual([]);
  });
});
