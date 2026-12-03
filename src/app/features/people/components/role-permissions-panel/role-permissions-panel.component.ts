import { Component, computed, inject, input, signal } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { PermissionCatalogService } from '../permission-matrix/permission-catalog.service';
import { PermissionDef, sameCodes } from '../permission-matrix/permission-matrix';
import { PermissionMatrixComponent } from '../permission-matrix/permission-matrix.component';

/** Permisos de un rol: se editan en la matriz los roles propios del conjunto; los del sistema solo se consultan. */
@Component({
  selector: 'app-role-permissions-panel',
  standalone: true,
  imports: [PermissionMatrixComponent],
  template: `
    <section class="card">
      <header class="card-header head">
        <h2>Permisos</h2>
        <span class="muted">{{ value().length }} de {{ catalog().length }}</span>
      </header>
      <div class="card-body">
        @if (!row().editable) {
          <p class="note">{{ row().isSystem ? 'Rol del sistema' : 'Rol de la empresa' }}: no se modifica desde el conjunto. Usa «Duplicar» para crear uno propio a partir de él.</p>
        } @else if (!canEdit()) {
          <p class="note">Necesitas el permiso de editar roles para cambiar sus permisos.</p>
        }

        @if (catalog().length) {
          <app-permission-matrix [catalog]="catalog()" [value]="value()" [editable]="canEdit()" (valueChange)="draft.set($event)" />
        } @else {
          <p class="muted">Cargando permisos…</p>
        }

        @if (dirty()) {
          <div class="bar">
            <span class="grow muted">Cambios sin guardar. Aplican a {{ row().memberCount ?? 0 }} usuario(s) con este rol.</span>
            <button type="button" class="btn btn-outline" (click)="draft.set(null)" [disabled]="saving()">Descartar</button>
            <button type="button" class="btn btn-primary" (click)="save()" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar permisos' }}</button>
          </div>
        }
      </div>
    </section>
  `,
  styleUrl: '../permission-matrix/permission-panel.scss',
})
export class RolePermissionsPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);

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
  readonly canEdit = computed(() => !!this.row().editable && this.perms.can('roles.update'));

  constructor() {
    inject(PermissionCatalogService).catalog().subscribe((c) => this.catalog.set(c));
  }

  save(): void {
    this.saving.set(true);
    this.api.patch(`/roles/${this.row().id}`, { permissions: this.value() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.draft.set(null);
        this.toast.success('Permisos del rol guardados');
        this.reload()();
      },
      error: () => this.saving.set(false),
    });
  }
}
