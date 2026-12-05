import { PERSONS_RESOURCE } from '../../features/people/people.resources';
import { BUILDINGS_RESOURCE, UNITS_RESOURCE } from '../../features/properties/properties.resources';
import { DynamicForm } from './dynamic-form';
import { FormSection } from './resource.models';

describe('DynamicForm', () => {
  const sections: FormSection[] = [{
    title: 'X',
    fields: [
      { key: 'kind', label: 'Tipo', type: 'select', default: 'natural', options: [] },
      { key: 'firstName', label: 'Nombre', type: 'text', visibleWhen: (v) => v['kind'] !== 'legal', requiredWhen: (v) => v['kind'] !== 'legal' },
      { key: 'legalName', label: 'Razón social', type: 'text', visibleWhen: (v) => v['kind'] === 'legal', requiredWhen: (v) => v['kind'] === 'legal' },
      { key: 'area', label: 'Área', type: 'decimal' },
      { key: 'rooms', label: 'Habitaciones', type: 'number' },
      { key: 'active', label: 'Activo', type: 'boolean', default: true },
      { key: 'code', label: 'Código', type: 'text', createOnly: true },
    ],
  }];

  it('aplica visibilidad y obligatoriedad según otros campos', () => {
    const f = new DynamicForm(sections, 'create', null);
    const g = f.group;
    expect(g.get('legalName')!.disabled).toBeTrue();
    expect(g.get('firstName')!.hasError('required')).toBeTrue();
    expect(g.valid).toBeFalse();

    g.get('kind')!.setValue('legal');
    expect(g.get('firstName')!.disabled).toBeTrue();   // oculto: ni se valida ni se envía
    expect(g.get('legalName')!.enabled).toBeTrue();
    expect(g.get('legalName')!.hasError('required')).toBeTrue();
    g.get('legalName')!.setValue('Constructora S.A.S.');
    expect(g.valid).toBeTrue();
  });

  it('crear: convierte números, no envía vacíos ni campos ocultos', () => {
    const f = new DynamicForm(sections, 'create', null);
    f.group.patchValue({ firstName: '  Ana ', area: '12,5', rooms: '3', code: 'A-1' });
    expect(f.payload()).toEqual({ kind: 'natural', firstName: 'Ana', area: 12.5, rooms: 3, active: true, code: 'A-1' });
  });

  it('editar: carga NUMERIC como texto limpio y envía solo lo que cambió (vaciar = null)', () => {
    const f = new DynamicForm(sections, 'edit', { kind: 'natural', firstName: 'Ana', area: '45.5000', rooms: 2, active: true, code: 'A-1' });
    expect(f.group.get('area')!.value).toBe('45.5');
    expect(f.group.get('code')!.disabled).toBeTrue(); // createOnly
    expect(f.payload()).toEqual({});
    const area = f.group.get('area')!;
    area.setValue(''); area.markAsDirty();
    const name = f.group.get('firstName')!;
    name.setValue('Ana María'); name.markAsDirty();
    expect(f.payload()).toEqual({ area: null, firstName: 'Ana María' });
  });

  it('el número entero rechaza decimales', () => {
    const f = new DynamicForm(sections, 'create', null);
    f.group.get('rooms')!.setValue('2.5');
    expect(f.group.get('rooms')!.invalid).toBeTrue();
  });

  it('fecha y hora: muestra la hora local y envía ISO en UTC', () => {
    const at = new Date(2026, 11, 2, 15, 30); // 2 dic 2026, 3:30 p. m. hora local
    const f = new DynamicForm([{ title: 'X', fields: [{ key: 'at', label: 'Hora', type: 'datetime' }] }], 'edit', { at: at.toISOString() });
    expect(f.group.get('at')!.value).toBe('2026-12-02T15:30');
    f.group.get('at')!.setValue('2026-12-03T08:05');
    f.group.get('at')!.markAsDirty();
    expect(f.payload()).toEqual({ at: new Date(2026, 11, 3, 8, 5).toISOString() });
  });
});

describe('Configuraciones de recursos', () => {
  const configs = { UNITS_RESOURCE, BUILDINGS_RESOURCE, PERSONS_RESOURCE };

  for (const [name, r] of Object.entries(configs)) {
    it(`${name}: claves de formulario únicas, columnas válidas y formulario de creación construible`, () => {
      const keys = r.form.flatMap((s) => s.fields.map((f) => f.key));
      expect(new Set(keys).size).withContext('claves repetidas').toBe(keys.length);
      expect(r.columns.length).toBeGreaterThan(0);
      for (const f of r.form.flatMap((s) => s.fields)) {
        if (f.type === 'select') expect(f.options?.length).withContext(f.key).toBeGreaterThan(0);
        if (f.type === 'relation') expect(f.relation?.endpoint).withContext(f.key).toBeTruthy();
      }
      expect(() => new DynamicForm(r.form, 'create', null)).not.toThrow();
    });
  }

  it('persona jurídica exige razón social y no nombres (como persons.validator.js)', () => {
    const f = new DynamicForm(PERSONS_RESOURCE.form, 'create', null);
    f.group.patchValue({ documentNumber: '900123456' });
    expect(f.group.get('firstName')!.hasError('required')).toBeTrue();
    f.group.get('personKind')!.setValue('legal');
    f.group.get('documentType')!.setValue('NIT');
    expect(f.group.get('firstName')!.disabled).toBeTrue();
    expect(f.group.get('legalName')!.hasError('required')).toBeTrue();
    f.group.get('legalName')!.setValue('Seguridad Andina S.A.S.');
    expect(f.group.valid).toBeTrue();
    const body = f.payload();
    expect(body['legalName']).toBe('Seguridad Andina S.A.S.');
    expect('firstName' in body).toBeFalse();
    expect('birthDate' in body).toBeFalse();
  });
});

describe('Ayuda de los campos (help)', () => {
  it('muestra el ícono (i) con la explicación solo en los campos que la tienen', async () => {
    const { TestBed } = await import('@angular/core/testing');
    const { FormControl } = await import('@angular/forms');
    const { DynamicFieldComponent } = await import('./dynamic-field/dynamic-field.component');
    const render = (field: unknown) => {
      const f = TestBed.createComponent(DynamicFieldComponent);
      f.componentRef.setInput('field', field);
      f.componentRef.setInput('control', new FormControl(null));
      f.detectChanges();
      return f;
    };
    const f = render({ key: 'coefficient', label: 'Coeficiente de copropiedad', type: 'decimal', help: 'Porcentaje del inmueble sobre el conjunto' });
    const el = f.nativeElement as HTMLElement;
    const btn = el.querySelector<HTMLButtonElement>('app-info-tip button');
    expect(btn).not.toBeNull();
    btn!.click();
    f.detectChanges();
    expect(el.querySelector('[role="tooltip"]')?.textContent).toContain('Porcentaje del inmueble');
    expect((render({ key: 'name', label: 'Nombre', type: 'text' }).nativeElement as HTMLElement).querySelector('app-info-tip')).toBeNull();
  });
});
