import { Component, computed, input, output, signal } from '@angular/core';
import { BASIC_ACTIONS, MatrixRow, PermissionDef, actionLabel, groupCatalog, moduleState, toggleModule, togglePermission } from './permission-matrix';

/**
 * Matriz de permisos por módulo (filas) y acción (columnas), con las acciones especiales al final de cada fila.
 * Sirve para el rol (value = sus permisos) y para el usuario (value = sus permisos efectivos; baseline = los de su rol, y se
 * resaltan las diferencias). Solo dibuja y emite: quien la usa guarda.
 */
@Component({
  selector: 'app-permission-matrix',
  standalone: true,
  template: `
    <div class="tools">
      <input type="search" class="form-control" placeholder="Buscar módulo" [value]="query()" (input)="query.set($any($event.target).value)" aria-label="Buscar módulo" />
      <label class="only"><input type="checkbox" [checked]="onlyGranted()" (change)="onlyGranted.set($any($event.target).checked)" /> Solo módulos con permisos</label>
      <span class="muted">{{ value().length }} permisos</span>
    </div>

    <div class="table-container">
      <table class="table matrix">
        <thead>
          <tr>
            <th>Módulo</th>
            @for (a of basic; track a) { <th class="center">{{ label(a) }}</th> }
            <th>Especiales</th>
          </tr>
        </thead>
        <tbody>
          @for (r of rows(); track r.module) {
            <tr>
              <th scope="row">
                <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -- el control está dentro del @if y la regla no lo ve -->
                <label class="module">
                  @if (editable()) {
                    <input type="checkbox" [checked]="state(r) === 'all'" [indeterminate]="state(r) === 'some'" (change)="setModule(r, $any($event.target).checked)" [attr.aria-label]="'Todo ' + r.label" />
                  }
                  {{ r.label }}
                </label>
              </th>
              @for (p of r.basic; track $index) {
                <td class="center" [class.add]="p && diff(p) === 'add'" [class.remove]="p && diff(p) === 'remove'">
                  @if (p) {
                    <input type="checkbox" [checked]="has(p)" [disabled]="locked(p)" (change)="set(r, p, $any($event.target).checked)"
                      [attr.aria-label]="r.label + ': ' + label(p.action)" [title]="hint(p)" />
                  }
                </td>
              }
              <td>
                <div class="specials">
                  @for (p of r.special; track p.code) {
                    <label class="special" [class.add]="diff(p) === 'add'" [class.remove]="diff(p) === 'remove'" [title]="hint(p)">
                      <input type="checkbox" [checked]="has(p)" [disabled]="locked(p)" (change)="set(r, p, $any($event.target).checked)" />
                      {{ label(p.action) }}
                    </label>
                  }
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td [attr.colspan]="basic.length + 2" class="muted">Ningún módulo coincide.</td></tr>
          }
        </tbody>
      </table>
    </div>

    @if (baseline()) {
      <p class="legend muted"><span class="swatch add"></span> concedido aparte del rol <span class="swatch remove"></span> quitado del rol</p>
    }
  `,
  styleUrl: './permission-matrix.component.scss',
})
export class PermissionMatrixComponent {
  readonly catalog = input.required<PermissionDef[]>();
  readonly value = input.required<string[]>();
  /** Permisos de referencia (los del rol) para resaltar las excepciones del usuario. */
  readonly baseline = input<string[] | null>(null);
  readonly editable = input(false);
  readonly valueChange = output<string[]>();

  readonly basic = BASIC_ACTIONS;
  readonly query = signal('');
  readonly onlyGranted = signal(false);

  private readonly selected = computed(() => new Set(this.value()));
  private readonly base = computed(() => (this.baseline() ? new Set(this.baseline()) : null));
  private readonly grouped = computed(() => groupCatalog(this.catalog()));

  readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const sel = this.selected();
    const base = this.base();
    return this.grouped().filter((r) =>
      (!q || r.label.toLowerCase().includes(q) || r.module.includes(q)) &&
      (!this.onlyGranted() || r.all.some((p) => sel.has(p.code) || base?.has(p.code))));
  });

  label = actionLabel;

  has(p: PermissionDef): boolean {
    return this.selected().has(p.code);
  }

  state(r: MatrixRow): 'all' | 'some' | 'none' {
    return moduleState(this.selected(), r);
  }

  /** No se puede marcar lo que uno no tiene (sí desmarcarlo). */
  locked(p: PermissionDef): boolean {
    return !this.editable() || (!p.assignable && !this.has(p));
  }

  diff(p: PermissionDef): 'add' | 'remove' | null {
    const base = this.base();
    if (!base) return null;
    if (this.has(p) && !base.has(p.code)) return 'add';
    if (!this.has(p) && base.has(p.code)) return 'remove';
    return null;
  }

  hint(p: PermissionDef): string {
    const d = this.diff(p);
    const extra = d === 'add' ? ' · concedido aparte del rol' : d === 'remove' ? ' · quitado del rol' : '';
    const lock = this.editable() && !p.assignable && !this.has(p) ? ' · no puedes concederlo porque tú no lo tienes' : '';
    return `${p.code}${extra}${lock}`;
  }

  set(r: MatrixRow, p: PermissionDef, on: boolean): void {
    this.valueChange.emit(togglePermission(this.value(), r, p, on));
  }

  setModule(r: MatrixRow, on: boolean): void {
    this.valueChange.emit(toggleModule(this.value(), r, on));
  }
}
