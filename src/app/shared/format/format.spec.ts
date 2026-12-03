import { formatDate, formatMoney, formatNumber, formatPercent } from './format';

// Intl separa con espacios no separables (U+00A0 / U+202F): se normalizan para comparar.
const n = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('format', () => {
  it('formatMoney: pesos sin decimales, acepta string del backend y descarta basura', () => {
    expect(n(formatMoney(1250000))).toBe('$ 1.250.000');
    expect(n(formatMoney('98500.00'))).toBe('$ 98.500');
    expect(formatMoney(null)).toBe('');
    expect(formatMoney('abc')).toBe('');
  });

  it('formatNumber y formatPercent usan coma decimal', () => {
    expect(formatNumber(1234.5)).toBe('1.234,5');
    expect(n(formatPercent('0.1234'))).toBe('12,34%');
  });

  it('una fecha sin hora no se corre de día por la zona horaria', () => {
    expect(n(formatDate('2026-03-01', 'date', 'America/Bogota'))).toContain('01');
    expect(n(formatDate('2026-03-01', 'date', 'America/Bogota'))).toContain('2026');
    expect(formatDate('2026-03-01', 'date', 'America/Bogota')).not.toContain('28');
  });

  it('un timestamp se muestra en la zona horaria del conjunto', () => {
    // 02:30 UTC del 2 de marzo = 21:30 del 1 de marzo en Bogotá (UTC-5)
    const s = n(formatDate('2026-03-02T02:30:00Z', 'datetime', 'America/Bogota'));
    expect(s).toContain('01');
    expect(s).toContain('9:30');
  });

  it('relative: "hace 2 horas" / "justo ahora"', () => {
    const now = Date.parse('2026-03-02T12:00:00Z');
    expect(formatDate('2026-03-02T10:00:00Z', 'relative', 'UTC', now)).toBe('hace 2 horas');
    expect(formatDate('2026-03-02T11:59:30Z', 'relative', 'UTC', now)).toBe('justo ahora');
    expect(formatDate('2026-03-03T12:00:00Z', 'relative', 'UTC', now)).toBe('mañana');
  });

  it('valores vacíos o inválidos devuelven cadena vacía', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('no-es-fecha')).toBe('');
  });
});
