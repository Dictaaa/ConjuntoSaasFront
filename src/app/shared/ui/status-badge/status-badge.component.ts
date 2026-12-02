import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StatusTone, statusDef } from './status-catalog';

/**
 * Etiqueta de estado con color: traduce el código del backend (`paid`, `in_progress`…).
 *   <app-status-badge status="overdue" />
 *   <app-status-badge [status]="r.depositStatus" domain="deposit" />
 *   <app-status-badge label="VIP" tone="info" />
 */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'def().tone' },
})
export class StatusBadgeComponent {
  readonly status = input<string | null | undefined>(null);
  readonly domain = input<string>();
  /** Sobrescriben el catálogo. */
  readonly label = input<string>();
  readonly tone = input<StatusTone>();

  readonly def = computed(() => {
    const d = statusDef(this.status(), this.domain());
    return { label: this.label() ?? d.label, tone: this.tone() ?? d.tone };
  });
}
