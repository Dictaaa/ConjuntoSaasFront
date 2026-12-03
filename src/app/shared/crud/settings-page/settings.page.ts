import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { PermissionsService } from '../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../core/context/plan-features.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { applyServerErrors } from '../../forms/form-errors';
import { isApiError } from '../../models/api-error';
import { EmptyStateComponent } from '../../ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../ui/loading/loading.component';
import { PageHeaderComponent } from '../../ui/page-header/page-header.component';
import { DynamicArrayComponent } from '../dynamic-array/dynamic-array.component';
import { DynamicFieldComponent } from '../dynamic-field/dynamic-field.component';
import { DynamicForm } from '../dynamic-form';
import { HasPendingChanges } from '../resource-routes';
import { ResourceTabsComponent } from '../resource-tabs/resource-tabs.component';
import { FieldDef, FormSection, ResourceTab } from '../resource.models';

/** Configuración de un registro único por conjunto (GET y PATCH sobre el mismo endpoint). */
export interface SettingsConfig {
  endpoint: string;
  title: string;
  subtitle?: string;
  updatePermission: string;
  sections: FormSection[];
  tabs?: ResourceTab[];
}

/** Página genérica de configuración: carga, edita (solo envía lo cambiado) y guarda. Sin permiso de edición queda en solo lectura. */
@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent, ResourceTabsComponent, DynamicFieldComponent, DynamicArrayComponent, LoadingComponent, EmptyStateComponent],
  templateUrl: './settings.page.html',
  styleUrl: '../resource-form/resource-form.page.scss',
})
export class SettingsPage implements OnInit, HasPendingChanges {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly settings = input.required<SettingsConfig>();
  readonly form = signal<DynamicForm | null>(null);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);
  readonly generalErrors = signal<string[]>([]);
  readonly canEdit = computed(() => !this.plan.isReadOnly() && this.perms.can(this.settings().updatePermission));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const s = this.settings();
    this.api.get<Record<string, unknown>>(s.endpoint).subscribe({
      next: (row) => {
        const df = new DynamicForm(s.sections, 'edit', row, this.destroyRef, { can: (p) => this.perms.can(p), hasFeature: (f) => this.plan.enabled(f) });
        if (!this.canEdit()) df.group.disable({ emitEvent: false });
        this.form.set(df);
      },
      error: () => this.error.set('No se pudo cargar la configuración.'),
    });
  }

  control(f: FieldDef): FormControl {
    return this.form()!.group.get(f.key) as FormControl;
  }

  hasPendingChanges(): boolean {
    return !!this.form()?.group.dirty;
  }

  save(): void {
    const df = this.form();
    if (!df || this.saving()) return;
    df.group.markAllAsTouched();
    this.generalErrors.set([]);
    if (df.group.invalid) return;
    const body = df.payload();
    if (!Object.keys(body).length) {
      this.toast.info('No hay cambios para guardar');
      return;
    }
    this.saving.set(true);
    this.api.patch<Record<string, unknown>>(this.settings().endpoint, body).subscribe({
      next: (row) => {
        this.saving.set(false);
        this.toast.success('Configuración guardada');
        this.form.set(new DynamicForm(this.settings().sections, 'edit', row, this.destroyRef, { can: (p) => this.perms.can(p), hasFeature: (f) => this.plan.enabled(f) }));
      },
      error: (e) => {
        this.saving.set(false);
        const rest = applyServerErrors(df.group, e);
        if (rest.length) this.generalErrors.set(rest);
        else if (isApiError(e) && !Array.isArray(e.details)) this.generalErrors.set([e.message]);
      },
    });
  }
}
