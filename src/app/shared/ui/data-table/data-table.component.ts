import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChildren, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ComplexContextService } from '../../../core/context/complex-context.service';
import { ListStore } from '../../data/list-store';
import { formatDate, formatMoney, formatNumber, formatPercent } from '../../format/format';
import { ApiError } from '../../models/api-error';
import { PageMeta, SortState } from '../../models/pagination';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { LoadingComponent } from '../loading/loading.component';
import { PaginatorComponent } from '../paginator/paginator.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { CellContext, CellTemplateDirective } from './cell-template.directive';
import { TableColumn, cellValue } from './table.models';

/**
 * Tabla de listados con orden y paginación en el backend, estados de carga/vacío/error
 * y vista de tarjetas en pantallas angostas.
 *
 * Con un ListStore (recomendado), todo queda conectado:
 *   <app-data-table [store]="list" [columns]="columns" [rowLink]="detailLink"
 *                   emptyTitle="Aún no hay inmuebles">
 *     <app-search-bar toolbar (search)="list.setSearch($event)" />
 *     <ng-template appCell="actions" let-row>…</ng-template>
 *   </app-data-table>
 *
 * Sin store: pasar rows/meta/loading/error/sort y escuchar sortChange/pageChange/limitChange/retry.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, EmptyStateComponent, LoadingComponent, PaginatorComponent, StatusBadgeComponent],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTableComponent<T = any> {
  private readonly router = inject(Router);
  private readonly ctx = inject(ComplexContextService);

  readonly columns = input.required<TableColumn<T>[]>();
  readonly store = input<ListStore<T> | null>(null);

  readonly rows = input<T[]>([]);
  readonly meta = input<PageMeta | null>(null);
  readonly loading = input(false);
  readonly error = input<ApiError | null>(null);
  readonly sort = input<SortState | null | undefined>(null);
  /** Hay búsqueda o filtros activos (cambia el mensaje de vacío). */
  readonly filtered = input(false);

  /** Campo único de cada fila para el rastreo de cambios. */
  readonly trackKey = input('id');
  /** Link al detalle: hace clicable la fila y convierte la columna principal en enlace. */
  readonly rowLink = input<((row: T) => string | unknown[]) | null>(null);
  readonly caption = input<string>();
  readonly emptyIcon = input('inbox');
  readonly emptyTitle = input('No hay registros todavía');
  readonly emptyMessage = input<string>();
  /** Ocultar el paginador (listas cortas sin paginar). */
  readonly hidePaginator = input(false);

  readonly sortChange = output<SortState | null>();
  readonly pageChange = output<number>();
  readonly limitChange = output<number>();
  readonly retry = output<void>();
  readonly clearFilters = output<void>();
  readonly rowClick = output<T>();

  private readonly cellTemplates = contentChildren(CellTemplateDirective);
  readonly templates = computed(() => {
    const map = new Map<string, TemplateRef<CellContext<T>>>();
    for (const t of this.cellTemplates()) map.set(t.key(), t.template as TemplateRef<CellContext<T>>);
    return map;
  });

  // Estado efectivo: del store si lo hay, si no de los inputs.
  readonly viewRows = computed(() => this.store()?.rows() ?? this.rows());
  readonly viewMeta = computed(() => { const s = this.store(); return s ? s.meta() : this.meta(); });
  readonly viewLoading = computed(() => this.store()?.loading() ?? this.loading());
  readonly viewError = computed(() => { const s = this.store(); return s ? s.error() : this.error(); });
  readonly viewSort = computed(() => { const s = this.store(); return s ? s.query().sort ?? null : this.sort() ?? null; });
  readonly viewFiltered = computed(() => this.store()?.hasFilters() ?? this.filtered());
  /** Antes de la primera respuesta no se muestra "vacío" sino el esqueleto. */
  readonly pending = computed(() => { const s = this.store(); return s ? !s.loaded() || (s.loading() && !s.rows().length) : this.loading() && !this.rows().length; });

  readonly primaryKey = computed(() => (this.columns().find((c) => c.primary) ?? this.columns()[0])?.key);

  trackRow = (index: number, row: T): unknown => (row as Record<string, unknown>)?.[this.trackKey()] ?? index;

  value(row: T, col: TableColumn<T>): unknown {
    return cellValue(row, col);
  }

  /** Texto de la celda según el tipo de columna. */
  display(row: T, col: TableColumn<T>): string {
    const v = cellValue(row, col);
    switch (col.type) {
      case 'money': return formatMoney(v) || '—';
      case 'number': return formatNumber(v) || '—';
      case 'percent': return formatPercent(v) || '—';
      case 'date': return formatDate(v, 'date', this.ctx.timezone()) || '—';
      case 'datetime': return formatDate(v, 'datetime', this.ctx.timezone()) || '—';
      case 'boolean': return v === true ? 'Sí' : v === false ? 'No' : '—';
      default: return v === null || v === undefined || v === '' ? '—' : String(v);
    }
  }

  align(col: TableColumn<T>): string {
    if (col.align) return col.align;
    return col.type === 'money' || col.type === 'number' || col.type === 'percent' ? 'end' : 'start';
  }

  sortDirection(col: TableColumn<T>): 'ascending' | 'descending' | null {
    const s = this.viewSort();
    if (!s || s.field !== (col.sortField ?? col.key)) return null;
    return s.direction === 'asc' ? 'ascending' : 'descending';
  }

  /** Ciclo: ascendente → descendente → sin orden (el del backend por defecto). */
  toggleSort(col: TableColumn<T>): void {
    if (!col.sortable || this.viewLoading()) return;
    const field = col.sortField ?? col.key;
    const cur = this.viewSort();
    const next: SortState | null =
      cur?.field !== field ? { field, direction: 'asc' } : cur.direction === 'asc' ? { field, direction: 'desc' } : null;
    this.store()?.setSort(next);
    this.sortChange.emit(next);
  }

  onPage(page: number): void {
    this.store()?.setPage(page);
    this.pageChange.emit(page);
  }

  onLimit(limit: number): void {
    this.store()?.setLimit(limit);
    this.limitChange.emit(limit);
  }

  onRetry(): void {
    this.store()?.reload();
    this.retry.emit();
  }

  onClearFilters(): void {
    this.store()?.clearFilters();
    this.clearFilters.emit();
  }

  /** Clic en la fila: ignora clics en botones, enlaces y campos dentro de la fila. */
  onRowClick(row: T, event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, input, select, textarea, label, [role="button"]')) return;
    if (window.getSelection()?.toString()) return; // el usuario está seleccionando texto
    this.rowClick.emit(row);
    const link = this.rowLink()?.(row);
    if (link) this.router.navigate(Array.isArray(link) ? link : [link]);
  }
}
