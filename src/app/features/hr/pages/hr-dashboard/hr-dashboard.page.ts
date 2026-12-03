import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ApiService } from '../../../../core/http/api.service';
import { EMPLOYMENT_ORIGINS, EMPLOYMENT_STATUSES, JOB_CATEGORIES, LEAVE_TYPES } from '../../../../shared/catalogs/labels';
import { ResourceTabsComponent } from '../../../../shared/crud/resource-tabs/resource-tabs.component';
import { formatMoney, formatNumber } from '../../../../shared/format/format';
import { DateTimePipe } from '../../../../shared/pipes/date-time.pipe';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { BASE, HR_TABS } from '../../hr.resources';

interface PersonRef { id: string; employee_code?: string; full_name: string }
export interface HrAlerts {
  today: string;
  days: number;
  contractsExpiring: { id: string; endDate: string; noticeDeadline: string; noticeOverdue: boolean; daysToEnd: number; employee?: { person?: { fullName: string } } }[];
  trialPeriodsEnding: { contract_id: string; full_name: string; trial_period_end: string }[];
  activeWithoutContract: PersonRef[];
  onLeaveToday: (PersonRef & { leave_type: string; start_date: string; end_date: string })[];
  missingSocialSecurity: (PersonRef & { no_eps: boolean; no_pension: boolean; no_arl: boolean; no_caja: boolean })[];
}
export interface HrStats {
  range: { from: string; to: string };
  headcount: { byStatus: { status: string; n: number }[]; byOrigin: { origin: string; n: number }[]; byCategory: { category: string; n: number }[] };
  salaries: { activeContracts: number; averageSalary: string | number; monthlyBase: string | number };
  overtime: { hours: string | number; amount: string | number };
  attendance: { lateCount: number; absences: number; justifiedAbsences: number; workedHours: string | number };
  leaves: { type: string; requests: number; days: string | number }[];
}

/** Barras proporcionales: [{ label, value, pct }]. */
export function shareBars<T>(rows: T[], label: (r: T) => string, value: (r: T) => number): { label: string; value: number; pct: number }[] {
  const max = Math.max(0, ...rows.map(value));
  return rows.map((r) => ({ label: label(r), value: value(r), pct: max ? (value(r) / max) * 100 : 0 }));
}

/** Afiliaciones que le faltan a un empleado según /hr/alerts. */
export function missingLabels(m: { no_eps: boolean; no_pension: boolean; no_arl: boolean; no_caja: boolean }): string {
  return [m.no_eps && 'EPS', m.no_pension && 'pensión', m.no_arl && 'ARL', m.no_caja && 'caja'].filter(Boolean).join(', ');
}

/** /admin/rrhh — qué requiere atención hoy (RR. HH.), pendientes por aprobar e indicadores (nómina). */
@Component({
  selector: 'app-hr-dashboard',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ResourceTabsComponent, StatCardComponent, EmptyStateComponent, DateTimePipe],
  templateUrl: './hr-dashboard.page.html',
  styleUrl: './hr-dashboard.page.scss',
})
export class HrDashboardPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);

  readonly tabs = HR_TABS;
  readonly base = BASE;
  readonly isHr = computed(() => this.perms.can('employees.update'));
  readonly canStats = computed(() => this.perms.can('payroll.view'));
  readonly leaveTypes: Partial<Record<string, string>> = LEAVE_TYPES;

  readonly alerts = signal<HrAlerts | null>(null);
  readonly alertsError = signal(false);
  readonly pending = signal<{ leaves: number; overtime: number } | null>(null);
  readonly stats = signal<HrStats | null>(null);
  readonly statsError = signal(false);
  readonly from = signal('');
  readonly to = signal('');

  readonly statusBars = computed(() => shareBars(this.stats()?.headcount.byStatus ?? [], (s) => (EMPLOYMENT_STATUSES as Partial<Record<string, string>>)[s.status] ?? s.status, (s) => s.n));
  readonly categoryBars = computed(() => shareBars(this.stats()?.headcount.byCategory ?? [], (c) => (JOB_CATEGORIES as Partial<Record<string, string>>)[c.category] ?? c.category, (c) => c.n));
  readonly originBars = computed(() => shareBars(this.stats()?.headcount.byOrigin ?? [], (o) => (EMPLOYMENT_ORIGINS as Partial<Record<string, string>>)[o.origin] ?? o.origin, (o) => o.n));
  readonly leaveBars = computed(() => shareBars(this.stats()?.leaves ?? [], (l) => this.leaveTypes[l.type] ?? l.type, (l) => Number(l.days)));
  readonly missingLabels = missingLabels;

  ngOnInit(): void {
    if (this.isHr()) {
      this.loadAlerts();
      this.loadPending();
    }
    if (this.canStats()) this.loadStats();
  }

  loadAlerts(): void {
    this.alertsError.set(false);
    this.api.get<HrAlerts>('/hr/alerts', { days: 60 }).subscribe({ next: (a) => this.alerts.set(a), error: () => this.alertsError.set(true) });
  }

  private loadPending(): void {
    forkJoin({
      leaves: this.api.list('/leave-requests', { status: 'pending', limit: 1 }),
      overtime: this.api.list('/overtime', { status: 'pending', limit: 1 }),
    }).subscribe({ next: (r) => this.pending.set({ leaves: r.leaves.meta.total, overtime: r.overtime.meta.total }), error: () => undefined });
  }

  loadStats(): void {
    this.statsError.set(false);
    this.stats.set(null);
    this.api.get<HrStats>('/hr/stats', { from: this.from() || null, to: this.to() || null }).subscribe({ next: (s) => this.stats.set(s), error: () => this.statsError.set(true) });
  }

  setRange(which: 'from' | 'to', value: string): void {
    (which === 'from' ? this.from : this.to).set(value);
    this.loadStats();
  }

  money(v: string | number | null | undefined): string {
    return formatMoney(v) || '$ 0';
  }

  num(v: string | number | null | undefined, d = 1): string {
    return formatNumber(v ?? 0, d);
  }
}
