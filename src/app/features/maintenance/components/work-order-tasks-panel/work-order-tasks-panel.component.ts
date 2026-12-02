import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { ResourceConfig } from '../../../../shared/crud/resource.models';
import { isApiError } from '../../../../shared/models/api-error';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { TASK_TOGGLE_STATUSES, WO_OPEN } from '../../maintenance.constants';

interface Task { id: string; description: string; isCompleted: boolean; completedAt: string | null }

/** Panel del detalle de la orden: lista de chequeo. El técnico marca; la administración agrega y quita. */
@Component({
  selector: 'app-work-order-tasks-panel',
  standalone: true,
  imports: [ReactiveFormsModule, DateTimePipe],
  templateUrl: './work-order-tasks-panel.component.html',
  styleUrl: '../maintenance-panels.scss',
})
export class WorkOrderTasksPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);

  // DetailPanelInputs
  readonly row = input.required<any>();
  readonly resource = input.required<ResourceConfig>();
  readonly reload = input.required<() => void>();

  readonly busy = signal<string | null>(null);
  readonly text = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] });

  readonly tasks = computed<Task[]>(() => this.row().workOrderTasks ?? []);
  readonly done = computed(() => this.tasks().filter((t) => t.isCompleted).length);
  readonly canToggle = computed(
    () => !this.plan.isReadOnly() && this.perms.can(['work_orders.update', 'work_orders.assign']) && TASK_TOGGLE_STATUSES.includes(this.row().status),
  );
  readonly canEdit = computed(() => !this.plan.isReadOnly() && this.perms.can('work_orders.assign') && WO_OPEN.includes(this.row().status));

  toggle(t: Task): void {
    if (!this.canToggle() || this.busy()) return;
    this.run(t.id, this.api.patch(`/work-orders/${this.row().id}/tasks/${t.id}`, { isCompleted: !t.isCompleted }));
  }

  add(): void {
    const description = this.text.value.trim();
    if (!description || this.busy()) {
      this.text.markAsTouched();
      return;
    }
    this.run('new', this.api.post(`/work-orders/${this.row().id}/tasks`, { description }), () => this.text.reset());
  }

  remove(t: Task): void {
    if (this.busy()) return;
    this.run(t.id, this.api.delete(`/work-orders/${this.row().id}/tasks/${t.id}`));
  }

  private run(key: string, req: ReturnType<ApiService['post']>, after?: () => void): void {
    this.busy.set(key);
    req.subscribe({
      next: () => {
        this.busy.set(null);
        after?.();
        this.reload()();
      },
      error: (e) => {
        this.busy.set(null);
        if (isApiError(e) && e.status < 500 && e.status !== 403) this.toast.error(e.message);
      },
    });
  }
}
