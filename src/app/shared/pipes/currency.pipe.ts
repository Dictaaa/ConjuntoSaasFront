import { Pipe, PipeTransform } from '@angular/core';
import { formatMoney } from '../format/format';

/**
 * Formatea montos en pesos colombianos: `{{ 1250000 | cop }}` → "$ 1.250.000".
 * Se llama `cop` (no `currency`) para no tapar el CurrencyPipe nativo de Angular.
 * Acepta number o string numérico (el backend envía los NUMERIC de Postgres como string).
 */
@Pipe({ name: 'cop', standalone: true })
export class CopCurrencyPipe implements PipeTransform {
  transform(value: number | string | null | undefined, decimals = 0): string {
    return formatMoney(value, decimals);
  }
}
