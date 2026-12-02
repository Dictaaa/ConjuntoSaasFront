import { Pipe, PipeTransform } from '@angular/core';

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * Formatea montos en pesos colombianos: `{{ 1250000 | cop }}` → "$ 1.250.000".
 * Se llama `cop` (no `currency`) para no tapar el CurrencyPipe nativo de Angular.
 * Acepta number o string numérico (el backend envía los NUMERIC de Postgres como string).
 */
@Pipe({ name: 'cop', standalone: true })
export class CopCurrencyPipe implements PipeTransform {
  transform(value: number | string | null | undefined, decimals = 0): string {
    if (value === null || value === undefined || value === '') return '';
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return '';
    const key = String(decimals);
    let f = formatters.get(key);
    if (!f) {
      f = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      formatters.set(key, f);
    }
    return f.format(n);
  }
}
