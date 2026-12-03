import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { ListStore } from '../../data/list-store';
import { SortState } from '../../models/pagination';
import { CellTemplateDirective } from './cell-template.directive';
import { DataTableComponent } from './data-table.component';
import { TableColumn } from './table.models';

interface Unit { id: string; code: string; balance: string; status: string; tower: { name: string } }

const UNITS: Unit[] = [
  { id: '1', code: 'A-101', balance: '150000', status: 'overdue', tower: { name: 'Torre A' } },
  { id: '2', code: 'B-202', balance: '0', status: 'paid', tower: { name: 'Torre B' } },
];

@Component({
  standalone: true,
  imports: [DataTableComponent, CellTemplateDirective],
  template: `
    <app-data-table [columns]="columns" [rows]="rows()" [loading]="loading()" [sort]="sort()" [filtered]="filtered()"
                    [rowLink]="link" (sortChange)="sorted = $event" (clearFilters)="cleared = true">
      <ng-template appCell="actions" let-row><button class="edit" type="button">Editar {{ row.code }}</button></ng-template>
    </app-data-table>
  `,
})
class HostComponent {
  columns: TableColumn<Unit>[] = [
    { key: 'code', header: 'Código', sortable: true },
    { key: 'tower.name', header: 'Torre' },
    { key: 'balance', header: 'Saldo', type: 'money' },
    { key: 'status', header: 'Estado', type: 'status' },
    { key: 'actions', header: '' },
  ];
  rows = signal<Unit[]>(UNITS);
  loading = signal(false);
  sort = signal<SortState | null>(null);
  filtered = signal(false);
  sorted: SortState | null | undefined;
  cleared = false;
  link = (u: Unit) => ['/admin/propiedades', u.id];
}

describe('DataTableComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  const text = (sel: string) => Array.from(el.querySelectorAll(sel)).map((e) => e.textContent!.replace(/\s+/g, ' ').trim());

  it('pinta filas con ruta anidada, moneda, estado traducido y plantilla propia', () => {
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    const first = text('tbody tr:first-child td');
    expect(first[0]).toBe('A-101');
    expect(first[1]).toBe('Torre A');
    expect(first[2].replace(/[\u00a0\u202f]/g, ' ')).toBe('$ 150.000');
    expect(first[3]).toBe('Vencida');
    expect(first[4]).toBe('Editar A-101');
    // La columna principal es un enlace al detalle
    expect(el.querySelector('tbody tr td.primary a')?.getAttribute('href')).toBe('/admin/propiedades/1');
    // data-label para la vista de tarjetas en móvil
    expect(el.querySelector('tbody td[data-label="Saldo"]')).not.toBeNull();
  });

  it('ordenar cicla asc → desc → sin orden', () => {
    const btn = () => el.querySelector<HTMLButtonElement>('th .sort')!;
    btn().click();
    expect(host.sorted).toEqual({ field: 'code', direction: 'asc' });
    host.sort.set({ field: 'code', direction: 'asc' }); fixture.detectChanges();
    expect(el.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe('ascending');
    btn().click();
    expect(host.sorted).toEqual({ field: 'code', direction: 'desc' });
    host.sort.set({ field: 'code', direction: 'desc' }); fixture.detectChanges();
    btn().click();
    expect(host.sorted).toBeNull();
  });

  it('clic en la fila navega al detalle, pero no si se hizo clic en un botón', () => {
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    el.querySelector<HTMLButtonElement>('tbody tr:first-child button.edit')!.click();
    expect(nav).not.toHaveBeenCalled();
    el.querySelector<HTMLElement>('tbody tr:first-child td[data-label="Torre"]')!.click();
    expect(nav).toHaveBeenCalledWith(['/admin/propiedades', '1']);
  });

  it('vacío sin filtros muestra el mensaje de vacío; con filtros ofrece limpiarlos', () => {
    host.rows.set([]); fixture.detectChanges();
    expect(el.textContent).toContain('No hay registros todavía');
    host.filtered.set(true); fixture.detectChanges();
    expect(el.textContent).toContain('Sin resultados');
    el.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    expect(host.cleared).toBeTrue();
  });

  it('primera carga sin filas muestra esqueleto en lugar de "vacío"', () => {
    host.rows.set([]); host.loading.set(true); fixture.detectChanges();
    expect(el.querySelector('app-loading')).not.toBeNull();
    expect(el.textContent).not.toContain('No hay registros');
  });
});

describe('DataTableComponent con ListStore', () => {
  it('toma filas del store y le delega la paginación', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const store = new ListStore<Unit>((q) => of({ data: UNITS, meta: { page: q.page, limit: 25, total: 60, pages: 3 } }));
    const fixture = TestBed.createComponent(DataTableComponent<Unit>);
    fixture.componentRef.setInput('columns', [{ key: 'code', header: 'Código' }]);
    fixture.componentRef.setInput('store', store);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('app-paginator')?.textContent).toContain('1–25 de 60');
    el.querySelector<HTMLButtonElement>('app-paginator button[aria-label="Página siguiente"]')!.click();
    expect(store.query().page).toBe(2);
  });
});
