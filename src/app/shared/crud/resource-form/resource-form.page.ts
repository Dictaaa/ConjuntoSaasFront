import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { applyServerErrors } from '../../forms/form-errors';
import { isApiError } from '../../models/api-error';
import { EmptyStateComponent } from '../../ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../ui/loading/loading.component';
import { PageHeaderComponent } from '../../ui/page-header/page-header.component';
import { PermissionsService } from '../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../core/context/plan-features.service';
import { DynamicArrayComponent } from '../dynamic-array/dynamic-array.component';
import { DynamicFieldComponent } from '../dynamic-field/dynamic-field.component';
import { DynamicForm } from '../dynamic-form';
import { LookupService } from '../lookup.service';
import { HasPendingChanges } from '../resource-routes';
import { FieldDef, ResourceConfig, flag } from '../resource.models';

/** Formulario genérico de creación (sin id) o edición (con id) a partir de ResourceConfig.form. */
@Component({
  selector: 'app-resource-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, DynamicFieldComponent, DynamicArrayComponent, LoadingComponent, EmptyStateComponent],
  templateUrl: './resource-form.page.html',
  styleUrl: './resource-form.page.scss',
})
export class ResourceFormPage implements OnInit, HasPendingChanges {
  private readonly api = inject(ApiService);
  private readonly lookup = inject(LookupService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly perms = inject(PermissionsService);
  private readonly route = inject(ActivatedRoute);
  private readonly plan = inject(PlanFeaturesService);
  private readonly formOpts = { can: (p: string) => this.perms.can(p), hasFeature: (f: string) => this.plan.enabled(f) };

  readonly resource = input.required<ResourceConfig>();
  /** Parámetro :id de la ruta (ausente al crear). */
  readonly id = input<string>();

  readonly isEdit = computed(() => !!this.id());
  readonly form = signal<DynamicForm | null>(null);
  readonly row = signal<any>(null);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly generalErrors = signal<string[]>([]);
  private saved = false;

  readonly title = computed(() => {
    const r = this.resource();
    const row = this.row();
    return this.isEdit() ? `Editar ${row ? r.title(row) : r.labels.singular}` : r.labels.create;
  });
  readonly backLink = computed(() => (this.isEdit() ? [this.resource().basePath, this.id()] : [this.resource().basePath]));
  readonly breadcrumbs = computed(() => {
    const r = this.resource();
    const row = this.row();
    return [
      { label: r.labels.plural, link: r.basePath },
      ...(this.isEdit() && row ? [{ label: r.title(row), link: [r.basePath, row.id] }] : []),
      { label: this.isEdit() ? 'Editar' : 'Nuevo' },
    ];
  });

  ngOnInit(): void {
    const r = this.resource();
    if (!this.isEdit()) {
      this.form.set(new DynamicForm(r.form, 'create', this.prefill(r), this.destroyRef, this.formOpts));
      return;
    }
    this.api.get<any>(`${r.endpoint}/${this.id()}`).subscribe({
      next: (row) => {
        this.row.set(row);
        // Ej. una factura emitida ya no se edita: se informa en lugar de mostrar un formulario que el backend rechazaría.
        if (!flag(r.editable, row)) {
          this.loadError.set(`Este registro ya no se puede editar en su estado actual.`);
          return;
        }
        this.form.set(new DynamicForm(r.editForm ?? r.form, 'edit', r.toForm ? r.toForm(row) : row, this.destroyRef, this.formOpts));
      },
      error: (e) => this.loadError.set(isApiError(e) && e.status === 404 ? 'No encontramos este registro. Puede que haya sido eliminado.' : 'No se pudo cargar la información.'),
    });
  }

  /**
   * Valores iniciales al crear: los default de cada campo, sobrescritos por query params con el mismo
   * nombre (ej. /admin/finanzas/pagos/nuevo?unitId=… desde el estado de cuenta).
   */
  private prefill(r: ResourceConfig): Record<string, unknown> {
    const qp = this.route.snapshot?.queryParamMap;
    const out: Record<string, unknown> = {};
    for (const f of r.form.flatMap((s) => s.fields)) {
      const fromUrl = f.type !== 'array' ? qp?.get(f.key) : null;
      out[f.key] = fromUrl ?? f.default;
    }
    return out;
  }

  /** Tras guardar: al detalle, o al listado si el recurso no tiene detalle (rowLink: null). */
  private afterSave(r: ResourceConfig, id: unknown): unknown[] {
    return r.rowLink === null || id == null ? [r.basePath] : [r.basePath, id];
  }

  control(f: FieldDef): FormControl {
    return this.form()!.group.get(f.key) as FormControl;
  }

  /** Un campo de relación al propio recurso no puede apuntarse a sí mismo (ej. torre padre). */
  exclude(f: FieldDef): string[] {
    return this.isEdit() && f.relation?.endpoint === this.resource().endpoint ? [this.id()!] : [];
  }

  hasPendingChanges(): boolean {
    return !this.saved && !!this.form()?.group.dirty;
  }

  submit(): void {
    const df = this.form();
    if (!df || this.saving()) return;
    this.generalErrors.set([]);
    df.group.markAllAsTouched();
    if (df.group.invalid) {
      this.focusFirstError();
      return;
    }
    const r = this.resource();
    const body = r.toPayload ? r.toPayload(df.payload(), this.isEdit() ? 'edit' : 'create') : df.payload();
    if (this.isEdit() && !Object.keys(body).length) {
      this.saved = true;
      this.router.navigate(this.afterSave(r, this.id()));
      return;
    }
    this.saving.set(true);
    const req = this.isEdit() ? this.api.patch<any>(`${r.endpoint}/${this.id()}`, body) : this.api.post<any>(r.endpoint, body);
    req.subscribe({
      next: (saved) => {
        this.saved = true;
        this.lookup.invalidate(r.endpoint);
        this.toast.success(this.isEdit() ? 'Cambios guardados' : `Se creó ${r.labels.withArticle} ${saved ? r.title(saved) : ''}`.trim());
        this.router.navigate(this.afterSave(r, saved?.id ?? this.id()));
      },
      error: (e) => {
        this.saving.set(false);
        // Errores por campo van debajo de cada campo; los demás (409 duplicado, reglas de negocio) arriba.
        const rest = applyServerErrors(df.group, e);
        const hadFieldErrors = isApiError(e) && Array.isArray(e.details) && e.details.length > rest.length;
        if (rest.length) this.generalErrors.set(rest);
        else if (!hadFieldErrors && isApiError(e)) this.generalErrors.set([e.message]);
        this.focusFirstError();
      },
    });
  }

  private focusFirstError(): void {
    setTimeout(() => (document.querySelector('app-dynamic-field.invalid input, app-dynamic-field.invalid select, app-dynamic-field.invalid textarea, .form-alert') as HTMLElement | null)?.focus?.());
  }
}
