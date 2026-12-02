import { Injectable, inject } from '@angular/core';
import { ComplexContextService } from '../../core/context/complex-context.service';
import { toNumber } from '../format/format';
import { TableColumn, cellValue, formatCell } from '../ui/data-table/table.models';
import { DownloadService } from './download.service';

/** Escapa un valor para CSV: comillas dobles si trae separador, comillas o saltos de línea. */
export function csvCell(v: unknown, sep = ';'): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Texto que empieza con = + - @ (o tab/CR) Excel lo ejecuta como fórmula: un nombre o una PQRS
 * escrita por un residente podría inyectar una. Se antepone ' para que quede como texto.
 */
export const neutralizeFormula = (s: string): string => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);

/**
 * Arma un CSV que Excel en español abre bien: separador `;`, BOM UTF-8 y números sin separador
 * de miles (decimal con coma), para que se puedan sumar.
 */
export function toCsv<T>(rows: readonly T[], columns: readonly TableColumn<T>[], timeZone = 'America/Bogota', sep = ';'): string {
  const value = (row: T, col: TableColumn<T>): string => {
    const v = cellValue(row, col);
    switch (col.type) {
      case 'money':
      case 'number': {
        const n = toNumber(v);
        return n === null ? '' : String(n).replace('.', ',');
      }
      default: {
        // Mismo texto que en pantalla (fechas, estados, enums traducidos), sin el "—" de vacío.
        const s = formatCell(row, col, timeZone);
        return s === '—' ? '' : neutralizeFormula(s);
      }
    }
  };
  const lines = [
    columns.map((c) => csvCell(c.header, sep)).join(sep),
    ...rows.map((r) => columns.map((c) => csvCell(value(r, c), sep)).join(sep)),
  ];
  return '﻿' + lines.join('\r\n');
}

/**
 * Exporta en el navegador lo que ya está cargado (la página actual de una tabla).
 * Para exportar todo un listado o reportes grandes, usar el endpoint de exportación del backend con DownloadService.
 */
@Injectable({ providedIn: 'root' })
export class ExportService {
  private readonly download = inject(DownloadService);
  private readonly ctx = inject(ComplexContextService);

  csv<T>(rows: readonly T[], columns: readonly TableColumn<T>[], filename: string): void {
    // Las columnas sin datos (acciones) no se exportan.
    const cols = columns.filter((c) => c.key !== 'actions');
    const name = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    this.download.save(new Blob([toCsv(rows, cols, this.ctx.timezone())], { type: 'text/csv;charset=utf-8' }), name);
  }
}
