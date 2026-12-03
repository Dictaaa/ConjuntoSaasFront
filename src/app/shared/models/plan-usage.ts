import { formatNumber } from '../format/format';
import { StatusTone } from '../ui/status-badge/status-catalog';

/** Una medida del plan (backend: core/planLimits.js). limit null = ilimitado. */
export interface PlanMeasure { used: number; limit: number | null; percent: number | null; nearLimit: boolean; atLimit: boolean }

/** Consumo del plan de la empresa: se cuenta para toda la empresa (todos sus conjuntos). */
export interface PlanUsage {
  plan: { id: string; code: string; name: string; subscriptionStatus: string } | null;
  complexes: PlanMeasure;
  units: PlanMeasure;
  users: PlanMeasure;
  storageMb: PlanMeasure;
}

export interface PlanUsageRow { key: keyof Omit<PlanUsage, 'plan'>; label: string; used: string; limit: string; percent: number | null; tone: StatusTone; text: string }

/** Qué se muestra de cada medida, en orden. */
const MEASURES: { key: PlanUsageRow['key']; label: string; fmt: (v: number) => string }[] = [
  { key: 'complexes', label: 'Conjuntos', fmt: (v) => formatNumber(v, 0) },
  { key: 'units', label: 'Inmuebles', fmt: (v) => formatNumber(v, 0) },
  { key: 'users', label: 'Usuarios de trabajo', fmt: (v) => formatNumber(v, 0) },
  { key: 'storageMb', label: 'Almacenamiento', fmt: (v) => (v >= 1024 ? `${formatNumber(v / 1024, 1)} GB` : `${formatNumber(v, v < 10 ? 1 : 0)} MB`) },
];

export const usageTone = (m: PlanMeasure): StatusTone => (m.atLimit ? 'danger' : m.nearLimit ? 'warning' : 'success');

/** Filas del consumo: "87 de 100 (87 %)", con tono según qué tan cerca está del límite. */
export function planUsageRows(u: PlanUsage | null | undefined): PlanUsageRow[] {
  if (!u) return [];
  return MEASURES.filter((d) => u[d.key]).map((d) => {
    const m = u[d.key];
    const used = d.fmt(m.used), limit = m.limit === null ? 'Ilimitado' : d.fmt(m.limit);
    return {
      key: d.key, label: d.label, used, limit, percent: m.percent, tone: m.limit === null ? 'neutral' : usageTone(m),
      text: m.limit === null ? `${used} (sin límite)` : `${used} de ${limit} (${m.percent} %)`,
    };
  });
}
