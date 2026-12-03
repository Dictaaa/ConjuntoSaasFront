import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { ConfirmService } from '../../../../shared/ui/confirm-dialog/confirm.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

interface Proxy {
  id: string;
  status: string;
  validUntil: string | null;
  rejectionReason: string | null;
  unit?: { code: string };
  grantorPerson?: { fullName: string };
  proxyPerson?: { fullName: string };
}

/** Panel del detalle: poderes de representación. La administración los ve todos; el propietario, los suyos. */
@Component({
  selector: 'app-assembly-proxies-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe, StatusBadgeComponent],
  template: `
    @if (items()?.length || staff()) {
      <section class="card">
        <header class="card-header head">
          <h2>Poderes</h2>
          @if (pending() > 0 && staff()) { <span class="chip-warn">{{ pending() }} por validar</span> }
        </header>
        <div class="card-body">
          @if (!items()?.length) {
            <p class="muted">Sin poderes registrados. Usa "Registrar poder" para un propietario que no asistirá.</p>
          } @else {
            <ul class="items">
              @for (p of items(); track p.id) {
                <li>
                  <span>
                    <strong>{{ p.unit?.code }}</strong> · {{ p.grantorPerson?.fullName }} → {{ p.proxyPerson?.fullName }}
                    @if (p.validUntil) { <small class="muted"> · hasta {{ p.validUntil | dateTime: 'date' }}</small> }
                    @if (p.rejectionReason) { <small class="danger"> · {{ p.rejectionReason }}</small> }
                  </span>
                  <span class="item-end">
                    <app-status-badge [status]="p.status" domain="proxy" />
                    @if (canAct()) {
                      @if (p.status === 'pending') {
                        <button type="button" class="btn btn-ghost btn-sm" [disabled]="busy() === p.id" (click)="act(p, 'validate')">Validar</button>
                        <button type="button" class="btn btn-ghost btn-sm" [disabled]="busy() === p.id" (click)="rejecting.set(p.id)">Rechazar</button>
                      }
                      @if (p.status === 'pending' || p.status === 'validated') {
                        <button type="button" class="btn btn-ghost btn-sm" [disabled]="busy() === p.id" (click)="revoke(p)">Revocar</button>
                      }
                    }
                  </span>
                  @if (rejecting() === p.id) {
                    <form class="inline-form" style="flex-basis: 100%" (ngSubmit)="reject(p)">
                      <input class="form-control" [formControl]="reason" maxlength="500" placeholder="Motivo del rechazo" aria-label="Motivo del rechazo" />
                      <button type="submit" class="btn btn-primary btn-sm" [disabled]="busy() === p.id">Rechazar</button>
                      <button type="button" class="btn btn-outline btn-sm" (click)="rejecting.set(null)">Cancelar</button>
                    </form>
                  }
                </li>
              }
            </ul>
          }
        </div>
      </section>
    }
  `,
  styleUrl: '../assembly-panels.scss',
})
export class AssemblyProxiesPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly items = signal<Proxy[] | null>(null);
  readonly busy = signal<string | null>(null);
  readonly rejecting = signal<string | null>(null);
  readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.maxLength(500)] });

  readonly staff = computed(() => this.perms.can('assemblies.update'));
  readonly canAct = computed(() => this.staff() && !this.plan.isReadOnly() && ['draft', 'convened', 'in_progress'].includes(this.row().status));
  readonly pending = computed(() => (this.items() ?? []).filter((p) => p.status === 'pending').length);

  constructor() {
    effect(() => {
      const id = this.row().id;
      this.row().status;
      untracked(() => this.load(id));
    });
  }

  load(id = this.row().id): void {
    this.api.get<Proxy[]>(`/assemblies/${id}/proxies`).subscribe({ next: (r) => this.items.set(r ?? []), error: () => this.items.set([]) });
  }

  act(p: Proxy, what: 'validate'): void {
    this.send(p, `/${what}`, undefined, 'Poder validado: el apoderado ya puede registrarse');
  }

  reject(p: Proxy): void {
    if (this.reason.invalid) {
      this.reason.markAsTouched();
      return;
    }
    this.send(p, '/reject', { reason: this.reason.value.trim() }, 'Poder rechazado', () => {
      this.rejecting.set(null);
      this.reason.reset();
    });
  }

  async revoke(p: Proxy): Promise<void> {
    const ok = await this.confirm.ask({ title: '¿Revocar el poder?', message: `${p.unit?.code}: ${p.proxyPerson?.fullName} ya no podrá representar al inmueble.`, confirmLabel: 'Revocar', tone: 'danger' });
    if (ok) this.send(p, '/revoke', undefined, 'Poder revocado');
  }

  private send(p: Proxy, suffix: string, body: unknown, ok: string, after?: () => void): void {
    if (this.busy()) return;
    this.busy.set(p.id);
    this.api.post(`/assemblies/${this.row().id}/proxies/${p.id}${suffix}`, body).subscribe({
      next: () => {
        this.busy.set(null);
        after?.();
        this.toast.success(ok);
        this.load();
      },
      error: (e) => {
        this.busy.set(null);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
