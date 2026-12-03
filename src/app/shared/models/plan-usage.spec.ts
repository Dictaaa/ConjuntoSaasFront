import { ADMIN_WIDGETS } from '../../features/dashboard/admin-dashboard.config';
import { visibleWidgets } from '../../features/dashboard/dashboard.models';
import { PlanUsage, planUsageRows } from './plan-usage';

const m = (used: number, limit: number | null) => {
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : null;
  return { used, limit, percent, nearLimit: percent !== null && percent >= 80, atLimit: limit !== null && used >= limit };
};
const usage = (p: Partial<PlanUsage> = {}): PlanUsage => ({
  plan: { id: 'p', code: 'starter', name: 'Starter', subscriptionStatus: 'active' },
  complexes: m(1, 1), units: m(87, 100), users: m(4, 15), storageMb: m(1536, null), ...p,
});
const n = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('Consumo del plan', () => {
  it('filas con tono según qué tan cerca está del límite', () => {
    const rows = planUsageRows(usage());
    expect(rows.map((r) => r.key)).toEqual(['complexes', 'units', 'users', 'storageMb']);
    expect(rows.map((r) => r.tone)).toEqual(['danger', 'warning', 'success', 'neutral']);
    expect(rows[1].text).toBe('87 de 100 (87 %)');
    expect(n(rows[3].used)).toBe('1,5 GB');
    expect(rows[3].limit).toBe('Ilimitado');
    expect(planUsageRows(null)).toEqual([]);
  });

  it('el bloque "Mi plan" del tablero: omite el conjunto único y avisa del límite', () => {
    const [w] = visibleWidgets(ADMIN_WIDGETS.filter((x) => x.key === 'plan'), { plan: usage() });
    expect(w.stats.map((s) => s.label)).toEqual(['Inmuebles', 'Usuarios de trabajo', 'Almacenamiento']);
    expect(w.stats[0]).toEqual(jasmine.objectContaining({ value: '87 / 100', tone: 'warning', hint: 'Cerca del límite del plan' }));
    expect(w.items[0].title).toBe('Plan Starter');
    const full = visibleWidgets(ADMIN_WIDGETS.filter((x) => x.key === 'plan'), { plan: usage({ units: m(100, 100) }) })[0];
    expect(full.stats[0].hint).toBe('Llegaste al límite del plan');
  });
});
