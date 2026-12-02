/**
 * Formateo en español de Colombia, compartido por los pipes (`cop`, `dateTime`) y la tabla de datos.
 * Los NUMERIC de Postgres llegan como string y las fechas como ISO (timestamps) o 'YYYY-MM-DD' (DATEONLY).
 */
const LOCALE = 'es-CO';
const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

const numberFmt = (key: string, opts: Intl.NumberFormatOptions) => {
  let f = cache.get(key) as Intl.NumberFormat | undefined;
  if (!f) cache.set(key, (f = new Intl.NumberFormat(LOCALE, opts)));
  return f;
};
const dateFmt = (key: string, opts: Intl.DateTimeFormatOptions) => {
  let f = cache.get(key) as Intl.DateTimeFormat | undefined;
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat(LOCALE, opts)));
  return f;
};

export const toNumber = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** `1250000` → "$ 1.250.000". */
export function formatMoney(value: unknown, decimals = 0): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFmt(`cop:${decimals}`, { style: 'currency', currency: 'COP', minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
}

/** `1234.5` → "1.234,5". */
export function formatNumber(value: unknown, maxDecimals = 2): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFmt(`num:${maxDecimals}`, { maximumFractionDigits: maxDecimals }).format(n);
}

/** `0.1234` → "12,34 %" (para coeficientes de copropiedad y porcentajes). */
export function formatPercent(value: unknown, maxDecimals = 2): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFmt(`pct:${maxDecimals}`, { style: 'percent', maximumFractionDigits: maxDecimals }).format(n);
}

export type DateMode = 'date' | 'datetime' | 'time' | 'long' | 'month' | 'relative';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const DATE_OPTS: Record<Exclude<DateMode, 'relative'>, Intl.DateTimeFormatOptions> = {
  date: { day: '2-digit', month: 'short', year: 'numeric' },
  datetime: { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' },
  time: { hour: 'numeric', minute: '2-digit' },
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  month: { month: 'long', year: 'numeric' },
};

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];
let relativeFmt: Intl.RelativeTimeFormat | null = null;

/**
 * Formatea una fecha en la zona horaria indicada.
 * Las fechas sin hora ('2026-03-01') se muestran tal cual, sin correrlas por la zona horaria.
 */
export function formatDate(value: unknown, mode: DateMode = 'date', timeZone = 'America/Bogota', now = Date.now()): string {
  if (value === null || value === undefined || value === '') return '';
  const dateOnly = typeof value === 'string' && DATE_ONLY.test(value);
  const d = value instanceof Date ? value : new Date(dateOnly ? `${value}T00:00:00Z` : (value as string | number));
  if (Number.isNaN(d.getTime())) return '';

  if (mode === 'relative') {
    const diff = Math.round((d.getTime() - now) / 1000);
    if (Math.abs(diff) < 60) return 'justo ahora';
    relativeFmt ??= new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
    const [unit, secs] = RELATIVE_STEPS.find(([, s]) => Math.abs(diff) >= s)!;
    return relativeFmt.format(Math.round(diff / secs), unit);
  }

  // Una fecha sin hora no tiene zona: mostrar en UTC evita que '2026-03-01' salga como 28 de febrero en Bogotá.
  const tz = dateOnly ? 'UTC' : timeZone;
  const opts = dateOnly && (mode === 'datetime' || mode === 'time') ? DATE_OPTS.date : DATE_OPTS[mode];
  return dateFmt(`${mode}:${tz}:${dateOnly}`, { ...opts, timeZone: tz }).format(d);
}
