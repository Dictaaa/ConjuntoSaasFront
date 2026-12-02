import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ApiService } from '../../../../core/http/api.service';
import { PQRS_STATUSES } from '../../../../shared/catalogs/labels';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { ResourceTab } from '../../../../shared/crud/resource.models';
import { formatNumber } from '../../../../shared/format/format';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';

export interface PqrsStats {
  total: number;
  open: number;
  overdue: number;
  slaCompliancePct: number | null;
  avgFirstResponseHours: number | null;
  avgResolutionHours: number | null;
  avgRating: number | null;
  byStatus: { status: string; n: number }[];
  byCategory: { category: string; n: number }[];
}

/** /admin/pqrs/indicadores — GET /pqrs/stats (pqrs.assign) con rango de fechas opcional. */
@Component({
  selector: 'app-pqrs-stats',
  standalone: true,
  imports: [PageHeaderComponent, ResourceTabsComponent, StatCardComponent, EmptyStateComponent],
  templateUrl: './pqrs-stats.page.html',
  styleUrl: './pqrs-stats.page.scss',
})
export class PqrsStatsPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly tabs = input<ResourceTab[]>([]);
  readonly from = signal('');
  readonly to = signal('');
  readonly stats = signal<PqrsStats | null>(null);
  readonly error = signal(false);
  readonly statuses: Partial<Record<string, string>> = PQRS_STATUSES;

  readonly maxStatus = computed(() => Math.max(1, ...(this.stats()?.byStatus ?? []).map((s) => s.n)));
  readonly maxCategory = computed(() => Math.max(1, ...(this.stats()?.byCategory ?? []).map((s) => s.n)));

  ngOnInit(): void {
    this.load();
  }

  setRange(which: 'from' | 'to', value: string): void {
    (which === 'from' ? this.from : this.to).set(value);
    this.load();
  }

  load(): void {
    const params: Record<string, string> = {};
    if (this.from()) params['from'] = this.from();
    if (this.to()) params['to'] = this.to();
    this.error.set(false);
    this.stats.set(null);
    this.api.get<PqrsStats>('/pqrs/stats', params).subscribe({ next: (s) => this.stats.set(s), error: () => this.error.set(true) });
  }

  hours(v: number | null): string | null {
    if (v === null) return null;
    return v >= 48 ? `${formatNumber(v / 24, 1)} días` : `${formatNumber(v, 1)} h`;
  }

  pct(v: number | null): string | null {
    return v === null ? null : `${formatNumber(v, 1)} %`;
  }

  rating(v: number | null): string | null {
    return v === null ? null : `${formatNumber(v, 2)} / 5`;
  }
}
