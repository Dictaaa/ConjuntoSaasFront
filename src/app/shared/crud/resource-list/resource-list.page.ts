import { NgComponentOutlet } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { ListStore } from '../../data/list-store';
import { FilterValue } from '../../models/pagination';
import { formatNumber } from '../../format/format';
import { ExportService } from '../../services/export.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { CellTemplateDirective } from '../../ui/data-table/cell-template.directive';
import { DataTableComponent } from '../../ui/data-table/data-table.component';
import { TableColumn } from '../../ui/data-table/table.models';
import { PageHeaderComponent } from '../../ui/page-header/page-header.component';
import { SearchBarComponent } from '../../ui/search-bar/search-bar.component';
import { LookupService } from '../lookup.service';
import { injectResourceAccess } from '../resource-access';
import { ResourceActionsComponent } from '../resource-actions/resource-actions.component';
import { ResourceTabsComponent } from '../resource-tabs/resource-tabs.component';
import { DetailPanelDef, FieldOption, FilterDef, ResourceConfig } from '../resource.models';

/** Listado genérico de un recurso: búsqueda, filtros, orden, paginación, exportación y acciones por fila. */
@Component({
  selector: 'app-resource-list-page',
  standalone: true,
  imports: [NgComponentOutlet, RouterLink, PageHeaderComponent, ResourceTabsComponent, DataTableComponent, CellTemplateDirective, SearchBarComponent, ResourceActionsComponent],
  templateUrl: './resource-list.page.html',
  styleUrl: './resource-list.page.scss',
})
export class ResourceListPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly lookup = inject(LookupService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly exporter = inject(ExportService);
  private readonly destroyRef = inject(DestroyRef);

  /** Llega desde data.resource de la ruta. */
  readonly resource = input.required<ResourceConfig>();
  readonly access = injectResourceAccess(this.resource);

  store!: ListStore<any>;
  /** Opciones de cada filtro (las de relación se cargan del backend). */
  readonly filterOptions = signal<Partial<Record<string, FieldOption[]>>>({});
  readonly deleting = signal<string | null>(null);

  /** Paneles sobre la tabla permitidos para este usuario. */
  readonly listPanels = computed(() =>
    (this.resource().listPanels ?? [])
      .map((p): DetailPanelDef => ('component' in p ? p : { component: p }))
      .filter((p) => this.access.allowed(p.permission))
      .map((p) => p.component),
  );
  readonly listPanelInputs = computed(() => ({ resource: this.resource(), rows: this.store.rows() }));

  /** Filtros que el usuario puede usar (algunos solo para el personal). */
  readonly filters = computed(() => (this.resource().filters ?? []).filter((f) => this.access.allowed(f.permission)));

  readonly columns = computed<TableColumn<any>[]>(() => {
    const cols = this.resource().columns;
    const inList = (this.resource().actions ?? []).some((a) => a.scope === 'row' && a.inList);
    const withActions = inList || this.access.canUpdateAny() || this.access.canDeleteAny();
    return withActions ? [...cols, { key: 'actions', header: '', align: 'end', width: inList ? 'auto' : '96px' }] : cols;
  });

  readonly subtitle = computed(() => {
    const m = this.store?.meta();
    if (!m) return null;
    const r = this.resource();
    return `${formatNumber(m.total)} ${m.total === 1 ? r.labels.singular : r.labels.plural.toLowerCase()}`;
  });

  /** Link de cada fila: el del recurso (rowLink) o el detalle; null = sin link. */
  readonly detailLink = computed(() => {
    const r = this.resource();
    if (r.rowLink === null) return null;
    return r.rowLink ?? ((row: { id: string }) => [r.basePath, row.id]);
  });

  ngOnInit(): void {
    const r = this.resource();
    const filters: Record<string, FilterValue> = {};
    for (const f of r.filters ?? []) if (f.default !== undefined) filters[f.key] = f.default;
    this.store = new ListStore<any>((q) => this.api.list(r.endpoint, q), { sort: r.defaultSort ?? null, filters }, this.destroyRef);
    this.loadFilterOptions(r.filters ?? []);
  }

  filterValue(f: FilterDef): string {
    const v = this.store.query().filters?.[f.key];
    return v === null || v === undefined ? '' : String(v);
  }

  onFilter(f: FilterDef, raw: string): void {
    this.store.setFilter(f.key, raw === '' ? null : raw);
  }

  exportCsv(): void {
    const r = this.resource();
    this.exporter.csv(this.store.rows(), r.columns, r.exportName ?? r.labels.plural.toLowerCase().replace(/\s+/g, '-'));
  }

  async remove(row: any): Promise<void> {
    const r = this.resource();
    if (!(await this.confirm.delete(`${r.labels.withArticle} ${r.title(row)}`))) return;
    this.deleting.set(row.id);
    this.api.delete(`${r.endpoint}/${row.id}`).subscribe({
      next: () => {
        this.toast.success(`Se eliminó ${r.labels.withArticle} ${r.title(row)}`);
        this.lookup.invalidate(r.endpoint);
        this.deleting.set(null);
        this.store.reload();
      },
      error: (e) => {
        this.deleting.set(null);
        // 409/422: tiene registros asociados u otra regla del backend.
        if (e?.status && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }

  private loadFilterOptions(filters: FilterDef[]): void {
    const sources = filters.map((f) =>
      f.relation ? this.lookup.options(f.relation).pipe(map((o) => [f.key, o] as const)) : of([f.key, f.options ?? []] as const),
    );
    if (!sources.length) return;
    forkJoin(sources).subscribe((pairs) => this.filterOptions.set(Object.fromEntries(pairs)));
  }
}
