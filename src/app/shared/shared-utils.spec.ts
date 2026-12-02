import { FormControl, FormGroup, Validators } from '@angular/forms';
import { applyServerErrors, errorMessage } from './forms/form-errors';
import { matchesAccept } from './forms/file-upload/file-upload.component';
import { filenameFromDisposition } from './services/download.service';
import { toCsv } from './services/export.service';
import { pageWindow } from './ui/paginator/paginator.component';
import { ConfirmService } from './ui/confirm-dialog/confirm.service';
import { statusDef } from './ui/status-badge/status-catalog';
import { TableColumn } from './ui/data-table/table.models';

describe('pageWindow', () => {
  it('muestra primera, última, vecinas y "…" solo cuando salta más de una página', () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 0)).toEqual([]);
    expect(pageWindow(1, 4)).toEqual([1, 2, 3, 4]);
    expect(pageWindow(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
    expect(pageWindow(3, 10)).toEqual([1, 2, 3, 4, 'gap', 10]);
  });
});

describe('statusDef', () => {
  it('traduce estados, respeta el dominio y humaniza los desconocidos', () => {
    expect(statusDef('overdue')).toEqual({ label: 'Vencida', tone: 'danger' });
    expect(statusDef('paid', 'deposit').label).toBe('Depósito pagado');
    expect(statusDef('some_new_state')).toEqual({ label: 'Some new state', tone: 'neutral' });
    expect(statusDef(null).label).toBe('—');
  });
});

describe('form-errors', () => {
  it('errorMessage: mensaje por validador, con parámetros y personalizados', () => {
    const c = new FormControl('ab', [Validators.minLength(5)]);
    expect(errorMessage(c.errors)).toBe('Mínimo 5 caracteres');
    expect(errorMessage({ pattern: {} }, { pattern: 'Solo números' })).toBe('Solo números');
    expect(errorMessage(null)).toBeNull();
  });

  it('applyServerErrors: pone los errores del backend en su campo y devuelve el resto', () => {
    const form = new FormGroup({ email: new FormControl(''), address: new FormGroup({ city: new FormControl('') }) });
    const rest = applyServerErrors(form, {
      status: 400, code: 'BAD_REQUEST', message: 'Datos inválidos',
      details: [{ field: 'email', message: 'Correo ya registrado' }, { field: 'address.city', message: 'Requerida' }, { field: 'otro', message: 'x' }],
    });
    expect(form.get('email')!.errors).toEqual({ server: 'Correo ya registrado' });
    expect(errorMessage(form.get('email')!.errors)).toBe('Correo ya registrado');
    expect(form.get('address.city')!.touched).toBeTrue();
    expect(rest).toEqual(['otro: x']);
    expect(applyServerErrors(form, new Error('x'))).toEqual([]);
  });
});

describe('toCsv', () => {
  interface R { name: string; amount: string; status: string; note: string | null }
  const cols: TableColumn<R>[] = [
    { key: 'name', header: 'Nombre' },
    { key: 'amount', header: 'Valor', type: 'money' },
    { key: 'status', header: 'Estado', type: 'status' },
    { key: 'note', header: 'Nota' },
  ];

  it('Excel en español: BOM, punto y coma, coma decimal y escapado', () => {
    const csv = toCsv<R>([{ name: 'Pérez; Ana', amount: '1500.50', status: 'paid', note: 'dijo "hola"' }], cols);
    expect(csv.startsWith('﻿')).toBeTrue();
    const [head, row] = csv.slice(1).split('\r\n');
    expect(head).toBe('Nombre;Valor;Estado;Nota');
    expect(row).toBe('"Pérez; Ana";1500,5;Pagada;"dijo ""hola"""');
  });

  it('neutraliza fórmulas en texto libre', () => {
    const csv = toCsv<R>([{ name: '=HYPERLINK("x")', amount: '-20', status: 'paid', note: '+57 300' }], cols);
    const row = csv.split('\r\n')[1];
    expect(row).toContain(`"'=HYPERLINK(""x"")"`);
    expect(row).toContain(';-20;'); // los números negativos no se tocan
    expect(row).toContain("'+57 300");
  });
});

describe('filenameFromDisposition', () => {
  it('lee filename y filename* (UTF-8)', () => {
    expect(filenameFromDisposition('attachment; filename="cartera.xlsx"')).toBe('cartera.xlsx');
    expect(filenameFromDisposition("attachment; filename*=UTF-8''paz%20y%20salvo%20A-101.pdf")).toBe('paz y salvo A-101.pdf');
    expect(filenameFromDisposition(null)).toBeNull();
  });
});

describe('matchesAccept', () => {
  const file = (name: string, type: string) => new File(['x'], name, { type });
  it('acepta por extensión, por tipo exacto y por comodín', () => {
    expect(matchesAccept(file('acta.PDF', 'application/pdf'), '.pdf')).toBeTrue();
    expect(matchesAccept(file('foto.jpg', 'image/jpeg'), 'image/*')).toBeTrue();
    expect(matchesAccept(file('foto.jpg', 'image/jpeg'), '.pdf,application/pdf')).toBeFalse();
    expect(matchesAccept(file('x.bin', ''), '')).toBeTrue();
  });
});

describe('ConfirmService', () => {
  it('resuelve con la respuesta y una pregunta nueva cancela la anterior', async () => {
    const s = new ConfirmService();
    const first = s.ask({ title: '¿Primera?' });
    const second = s.delete('el inmueble A-101');
    expect(await first).toBeFalse();
    expect(s.current()?.title).toBe('¿Eliminar el inmueble A-101?');
    expect(s.current()?.tone).toBe('danger');
    s.respond(true);
    expect(await second).toBeTrue();
    expect(s.current()).toBeNull();
  });
});
