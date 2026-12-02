import { Pipe, PipeTransform, inject } from '@angular/core';
import { ComplexContextService } from '../../core/context/complex-context.service';
import { DateMode, formatDate } from '../format/format';

/**
 * Fechas en la zona horaria del conjunto activo:
 *   {{ r.createdAt | dateTime }}             → "05 mar 2026"
 *   {{ r.createdAt | dateTime: 'datetime' }} → "05 mar 2026, 3:40 p. m."
 *   {{ r.createdAt | dateTime: 'relative' }} → "hace 2 horas"
 * 'relative' no se refresca solo: úsalo en vistas que se recargan.
 */
@Pipe({ name: 'dateTime', standalone: true })
export class DateTimePipe implements PipeTransform {
  private readonly ctx = inject(ComplexContextService);

  transform(value: string | number | Date | null | undefined, mode: DateMode = 'date'): string {
    return formatDate(value, mode, this.ctx.timezone());
  }
}
