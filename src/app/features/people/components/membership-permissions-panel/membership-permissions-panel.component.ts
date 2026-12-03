import { Component, computed, inject, input, signal } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { PermissionCatalogService } from '../permission-matrix/permission-catalog.service';
import { PermissionDef, overridesFrom, sameCodes } from '../permission-matrix/permission-matrix';
import { PermissionMatrixComponent } from '../permission-matrix/permission-matrix.component';

/** Estados en los que el usuario conserva su acceso (los demás se gestionan invitándolo de nuevo). */
export const LIVE_MEMBERSHIP = ['active', 'invited', 'suspended'];

/**
 * Permisos efectivos de un usuario en el conjunto: los de su rol más las excepciones. Marcar o desmarcar una casilla crea la
 * excepción (concedido aparte o quitado del rol); el backend las guarda como { grant, revoke }.
 */
@Component({
  selector: 'app-membership-permissions-panel',
  standalone: true,
  imports: [PermissionMatrixComponent],
  template: `
    <section class="card">
      <header class="card-header head">
        <h2>Permisos de este usuario</h2>
        <span class="muted">
          Rol: {{ row().role?.name ?? '—' }}
          @if (exceptions(); as n) { · {{ n }} excepción(es) }
        </span>
      </header>
      <div class="card-body">
        @if (row().isSelf) {
          <p class="note">Son tus propios permisos: otra persona con acceso a roles y permisos debe cambiarlos.</p>
        } @else if (!canEdit() && perms.can('roles.assign_permissions')) {
          <p class="note">El acceso está revocado o vencido: invítalo de nuevo para cambiar sus permisos.</p>
        }

        @if (catalog().length) {
          <app-permission-matrix [catalog]="catalog()" [value]="value()" [baseline]="row().rolePermissions ?? []" [editable]="canEdit()" (valueChange)="draft.set($event)" />
        } @else {
          <p class="muted">Cargando permisos…</p>
        }

        @if (canEdit() && (dirty() || row().overrides?.length)) {
          <div class="bar">
            @if (dirty()) {
              <span class="grow muted">Cambios sin guardar.</span>
              <button type="button" class="btn btn-outline" (click)="draft.set(null)" [disabled]="saving()">Descartar</button>
              <button type="button" class="btn btn-primary" (click)="save(value())" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar permisos' }}</button>
            } @else {
              <button type="button" class="btn btn-outline" (click)="save(row().rolePermissions ?? [])" [disabled]="saving()">Volver a los permisos del rol</button>
            }
          </div>
        }
      </div>
    </section>
  `,
  styleUrl: '../permission-matrix/permission-panel.scss',
})
export class MembershipPermissionsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  readonly perms = inject(PermissionsService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly catalog = signal<PermissionDef[]>([]);
  readonly draft = signal<string[] | null>(null);
  readonly saving = signal(false);

  readonly saved = computed<string[]>(() => this.row().permissions ?? []);
  readonly value = computed(() => this.draft() ?? this.saved());
  readonly dirty = computed(() => this.draft() !== null && !sameCodes(this.draft()!, this.saved()));
  readonly exceptions = computed(() => (this.row().overrides ?? []).length);
  readonly canEdit = computed(() => this.perms.can('roles.assign_permissions') && !this.row().isSelf && LIVE_MEMBERSHIP.includes(this.row().status));

  constructor() {
    inject(PermissionCatalogService).catalog().subscribe((c) => this.catalog.set(c));
  }

  save(value: string[]): void {
    this.saving.set(true);
    this.api.put(`/memberships/${this.row().id}/permissions`, overridesFrom(this.row().rolePermissions ?? [], value)).subscribe({
      next: () => {
        this.saving.set(false);
        this.draft.set(null);
        this.toast.success('Permisos del usuario guardados');
        this.reload()();
      },
      error: () => this.saving.set(false),
    });
  }
}
