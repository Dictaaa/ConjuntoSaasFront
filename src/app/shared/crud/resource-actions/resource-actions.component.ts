import { booleanAttribute, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { PermissionsService } from '../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../core/context/plan-features.service';
import { ToastService } from '../../../core/notifications/toast.service';
import { applyServerErrors } from '../../forms/form-errors';
import { isApiError } from '../../models/api-error';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { ModalComponent } from '../../ui/modal/modal.component';
import { DynamicArrayComponent } from '../dynamic-array/dynamic-array.component';
import { DynamicFieldComponent } from '../dynamic-field/dynamic-field.component';
import { DynamicForm } from '../dynamic-form';
import { LookupService } from '../lookup.service';
import { injectResourceAccess } from '../resource-access';
import { ActionRequest, ActionResult, FieldDef, FormSection, ResourceAction, ResourceConfig } from '../resource.models';

/**
 * Botones de las acciones declarativas de un recurso (ResourceConfig.actions) y su ejecución:
 * confirmación o formulario en modal → petición al backend → aviso o modal de resultado.
 *   <app-resource-actions [resource]="r" scope="row" [row]="row" (done)="reload()" />
 */
@Component({
  selector: 'app-resource-actions',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ModalComponent, DynamicFieldComponent, DynamicArrayComponent],
  templateUrl: './resource-actions.component.html',
  styleUrl: './resource-actions.component.scss',
})
export class ResourceActionsComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmSvc = inject(ConfirmService);
  private readonly lookup = inject(LookupService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly resource = input.required<ResourceConfig>();
  readonly scope = input<'row' | 'list'>('row');
  readonly row = input<any>(null);
  /** En la fila del listado: solo acciones con inList y botones compactos. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Tras ejecutar una acción con éxito (para recargar). */
  readonly done = output<{ action: ResourceAction; result: unknown }>();

  readonly access = injectResourceAccess(this.resource);
  readonly actions = computed(() =>
    (this.resource().actions ?? []).filter(
      (a) => a.scope === this.scope() && (!this.inline() || a.inList) && this.access.canRun(a, this.scope() === 'row' ? this.row() : {}),
    ),
  );

  readonly running = signal<string | null>(null);
  // Formulario de la acción
  readonly current = signal<ResourceAction | null>(null);
  readonly form = signal<DynamicForm | null>(null);
  readonly formOpen = signal(false);
  readonly formError = signal<string | null>(null);
  // Resultado
  readonly result = signal<ActionResult | null>(null);
  readonly resultOpen = signal(false);

  async run(a: ResourceAction): Promise<void> {
    if (this.running()) return;
    const row = this.row();
    const sections = typeof a.form === 'function' ? a.form(row) : a.form;
    if (sections?.length) {
      this.current.set(a);
      this.formError.set(null);
      this.form.set(new DynamicForm(sections, 'create', a.initial ? this.withDefaults(sections, a.initial(row)) : null, this.destroyRef, {
        can: (p) => this.perms.can(p), hasFeature: (f) => this.plan.enabled(f),
      }));
      this.formOpen.set(true);
      return;
    }
    if (a.confirm) {
      const c = a.confirm(row);
      const ok = await this.confirmSvc.ask({ title: c.title, message: c.message, confirmLabel: c.confirmLabel ?? a.label, tone: a.tone === 'danger' ? 'danger' : 'primary' });
      if (!ok) return;
    }
    this.execute(a, {});
  }

  submitForm(): void {
    const a = this.current();
    const df = this.form();
    if (!a || !df) return;
    df.group.markAllAsTouched();
    if (df.group.invalid) return;
    this.execute(a, df.payload());
  }

  /** Valores iniciales: los del registro y, si faltan, los `default` de cada campo. */
  private withDefaults(sections: FormSection[], initial: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const f of sections.flatMap((s) => s.fields)) out[f.key] = initial[f.key] ?? f.default;
    return out;
  }

  control(f: FieldDef): FormControl {
    return this.form()!.group.get(f.key) as FormControl;
  }

  private execute(a: ResourceAction, body: Record<string, unknown>): void {
    const row = this.row();
    if (!a.request) return;
    const req = a.request(row, body, this.access.actionContext());
    this.running.set(a.key);
    this.formError.set(null);
    this.send(req).subscribe({
      next: (res) => {
        this.running.set(null);
        this.formOpen.set(false);
        this.lookup.invalidate(this.resource().endpoint);
        if (a.result) {
          this.result.set(a.result(res, row));
          this.resultOpen.set(true);
        } else {
          this.toast.success(a.successMessage?.(res, row) ?? 'Listo');
        }
        this.done.emit({ action: a, result: res });
      },
      error: (e) => {
        this.running.set(null);
        const df = this.form();
        const rest = df && this.formOpen() ? applyServerErrors(df.group, e) : [];
        const msg = rest[0] ?? (isApiError(e) ? e.message : 'No se pudo completar la acción');
        if (this.formOpen()) this.formError.set(msg);
        // 5xx/403/402 ya los avisa el interceptor
        else if (!isApiError(e) || (e.status < 500 && e.status !== 403 && e.status !== 402)) this.toast.error(msg);
      },
    });
  }

  private send(r: ActionRequest): Observable<unknown> {
    switch (r.method) {
      case 'get': return this.api.get(r.path);
      case 'put': return this.api.put(r.path, r.body);
      case 'patch': return this.api.patch(r.path, r.body);
      case 'delete': return this.api.delete(r.path);
      default: return this.api.post(r.path, r.body);
    }
  }
}
