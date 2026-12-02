import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { WORK_ORDER_STATUSES } from '../../../../shared/catalogs/labels';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { formatMoney, formatNumber } from '../../../../shared/format/format';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { BASE, MAINTENANCE_TABS } from '../../maintenance.resources';

interface PlanDue { id: string; title: string; next_due_date: string; asset_code: string | null }
interface AssetRef { id: string; code: string; name: string; warranty_until?: string }

export interface MaintenanceAlerts {
  today: string;
  days: number;
  plansOverdue: PlanDue[];
  plansDue: PlanDue[];
  warrantiesExpiring: AssetRef[];
  assetsOutOfService: AssetRef[];
  workOrdersOverdue: number;
}

export interface MaintenanceStats {
  total: number;
  open: number;
  done: number;
  overdue: number;
  preventive: number;
  corrective: number;
  preventivePct: number | null;
  mttrHours: number | null;
  totalCost: string | number;
  avgRating: number | null;
  byStatus: { status: string; n: number }[];
  costByCategory: { category: string; orders: number; cost: string }[];
  topAssetsByCost: { code: string; name: string; orders: number; cost: string }[];
  monthlyCost: { month: string; orders: number; cost: string }[];
}

/** Barras proporcionales: [{ label, value, pct }]. */
export function bars<T>(rows: T[], label: (r: T) => string, value: (r: T) => number): { label: string; value: number; pct: number }[] {
  const max = Math.max(0, ...rows.map(value));
  return rows.map((r) => ({ label: label(r), value: value(r), pct: max ? (value(r) / max) * 100 : 0 }));
}

/** /admin/mantenimiento — alertas del día (maintenance.view) e indicadores (work_orders.assign). */
@Component({
  selector: 'app-maintenance-dashboard',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ResourceTabsComponent, StatCardComponent, EmptyStateComponent, DateTimePipe],
  templateUrl: './maintenance-dashboard.page.html',
  styleUrl: './maintenance-dashboard.page.scss',
})
export class MaintenanceDashboardPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);

  readonly tabs = MAINTENANCE_TABS;
  readonly base = BASE;
  readonly canStats = computed(() => this.perms.can('work_orders.assign'));
  readonly canReport = computed(() => this.perms.can('maintenance.create'));
  readonly statuses: Partial<Record<string, string>> = WORK_ORDER_STATUSES;

  readonly alerts = signal<MaintenanceAlerts | null>(null);
  readonly alertsError = signal(false);
  readonly stats = signal<MaintenanceStats | null>(null);
  readonly statsError = signal(false);
  readonly from = signal('');
  readonly to = signal('');

  readonly statusBars = computed(() => bars(this.stats()?.byStatus ?? [], (s) => this.statuses[s.status] ?? s.status, (s) => s.n));
  readonly categoryBars = computed(() => bars(this.stats()?.costByCategory ?? [], (c) => c.category, (c) => Number(c.cost)));
  readonly monthBars = computed(() => bars(this.stats()?.monthlyCost ?? [], (m) => m.month, (m) => Number(m.cost)));

  ngOnInit(): void {
    this.loadAlerts();
    if (this.canStats()) this.loadStats();
  }

  loadAlerts(): void {
    this.alertsError.set(false);
    this.api.get<MaintenanceAlerts>('/maintenance/alerts', { days: 30 }).subscribe({ next: (a) => this.alerts.set(a), error: () => this.alertsError.set(true) });
  }

  loadStats(): void {
    this.statsError.set(false);
    this.stats.set(null);
    this.api
      .get<MaintenanceStats>('/maintenance/stats', { from: this.from() || null, to: this.to() || null })
      .subscribe({ next: (s) => this.stats.set(s), error: () => this.statsError.set(true) });
  }

  setRange(which: 'from' | 'to', value: string): void {
    (which === 'from' ? this.from : this.to).set(value);
    this.loadStats();
  }

  money(v: string | number | null | undefined): string {
    return formatMoney(v) || '$ 0';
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
