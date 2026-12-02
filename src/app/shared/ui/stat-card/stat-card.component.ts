import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusTone } from '../status-badge/status-catalog';

/**
 * Indicador (KPI) del dashboard. El valor llega ya formateado (`'$ 12.400.000'`, `'87 %'`).
 *   <app-stat-card label="Cartera vencida" [value]="overdue | cop" icon="receipt_long" tone="danger"
 *                  hint="32 facturas" link="/admin/finanzas/cartera" />
 */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'tone()' },
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input<string | number | null>(null);
  readonly icon = input<string>();
  readonly hint = input<string | null>();
  readonly tone = input<StatusTone>('neutral');
  readonly link = input<string | unknown[] | null>(null);
  readonly loading = input(false);
}
