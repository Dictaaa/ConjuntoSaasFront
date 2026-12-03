import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { ComplexContextService } from '../../../core/context/complex-context.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { isApiError } from '../../models/api-error';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { TableColumn, cellValue, formatCell } from '../../ui/data-table/table.models';
import { EmptyStateComponent } from '../../ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../ui/loading/loading.component';
import { PageHeaderComponent } from '../../ui/page-header/page-header.component';
import { StatusBadgeComponent } from '../../ui/status-badge/status-badge.component';
import { LookupService } from '../lookup.service';
import { injectResourceAccess } from '../resource-access';
import { ResourceActionsComponent } from '../resource-actions/resource-actions.component';
import { DetailPanelDef, DetailSection, FieldDef, ResourceConfig } from '../resource.models';

/** Si el recurso no define `detail`, se arma a partir de las secciones del formulario. */
function detailFromForm(r: ResourceConfig): DetailSection[] {
  return r.form.map((s) => ({
    title: s.title,
    fields: s.fields
      .filter((f) => f.type !== 'relation' && f.type !== 'array')
      .map((f: FieldDef): TableColumn => ({
        key: f.key,
        header: f.label,
        type: f.type === 'boolean' ? 'boolean' : f.type === 'date' ? 'date' : f.type === 'number' || f.type === 'decimal' ? 'number' : 'text',
        labels: f.options ? Object.fromEntries(f.options.map((o) => [String(o.value), o.label])) : undefined,
        suffix: f.suffix ? ` ${f.suffix}` : undefined,
      })),
  }));
}

/** Detalle genérico: datos por secciones, paneles propios del módulo y acciones (editar, eliminar). */
@Component({
  selector: 'app-resource-detail-page',
  standalone: true,
  imports: [NgComponentOutlet, RouterLink, PageHeaderComponent, StatusBadgeComponent, LoadingComponent, EmptyStateComponent, ResourceActionsComponent],
  templateUrl: './resource-detail.page.html',
  styleUrl: './resource-detail.page.scss',
})
export class ResourceDetailPage {
  private readonly api = inject(ApiService);
  private readonly ctx = inject(ComplexContextService);
  private readonly lookup = inject(LookupService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly resource = input.required<ResourceConfig>();
  readonly id = input.required<string>();
  readonly access = injectResourceAccess(this.resource);

  readonly row = signal<any>(null);
  readonly error = signal<string | null>(null);
  readonly deleting = signal(false);

  readonly sections = computed(() => this.resource().detail ?? detailFromForm(this.resource()));
  /** Paneles propios permitidos para este usuario. */
  readonly panels = computed(() =>
    (this.resource().detailPanels ?? [])
      .map((p): DetailPanelDef => ('component' in p ? p : { component: p }))
      .filter((p) => this.access.allowed(p.permission))
      .map((p) => p.component),
  );
  readonly breadcrumbs = computed(() => {
    const r = this.resource();
    return [{ label: r.labels.plural, link: r.basePath }, { label: this.row() ? r.title(this.row()) : '…' }];
  });
  /** Inputs para los paneles propios (DetailPanelInputs). */
  readonly panelInputs = computed(() => ({ row: this.row(), resource: this.resource(), reload: () => this.load() }));

  constructor() {
    // Recarga si cambia el :id con el mismo componente (navegar entre registros del mismo recurso).
    effect(() => {
      this.id();
      untracked(() => { this.row.set(null); this.load(); });
    }, { allowSignalWrites: true });
  }

  load(): void {
    const r = this.resource();
    this.api.get<any>(`${r.endpoint}/${this.id()}`).subscribe({
      next: (res) => { this.row.set(r.fromDetail ? r.fromDetail(res) : res); this.error.set(null); },
      error: (e) => this.error.set(isApiError(e) && e.status === 404 ? 'No encontramos este registro. Puede que haya sido eliminado.' : 'No se pudo cargar la información.'),
    });
  }

  /** Celda de una tabla hija (raw = valor sin formato, para estados). */
  cell(r: unknown, col: TableColumn, raw = false): unknown {
    return raw ? cellValue(r, col) : formatCell(r, col, this.ctx.timezone());
  }

  isNumeric(col: TableColumn): boolean {
    return col.type === 'money' || col.type === 'number' || col.type === 'percent' || col.align === 'end';
  }

  raw(col: TableColumn): unknown {
    return cellValue(this.row(), col);
  }

  display(col: TableColumn): string {
    return formatCell(this.row(), col, this.ctx.timezone());
  }

  async remove(): Promise<void> {
    const r = this.resource();
    const row = this.row();
    if (!row || !(await this.confirm.delete(`${r.labels.withArticle} ${r.title(row)}`))) return;
    this.deleting.set(true);
    this.api.delete(`${r.endpoint}/${row.id}`).subscribe({
      next: () => {
        this.lookup.invalidate(r.endpoint);
        this.toast.success(`Se eliminó ${r.labels.withArticle} ${r.title(row)}`);
        this.router.navigate([r.basePath]);
      },
      error: (e) => {
        this.deleting.set(false);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
