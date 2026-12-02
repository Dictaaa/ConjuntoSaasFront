import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PAGE_SIZES, PageMeta } from '../../models/pagination';
import { formatNumber } from '../../format/format';

type PageItem = number | 'gap';

/** Números de página a mostrar: primera, última y vecinas de la actual, con "…" en los saltos. */
export function pageWindow(current: number, total: number, around = 1): PageItem[] {
  if (total <= 1) return total === 1 ? [1] : [];
  const pages = new Set<number>([1, total]);
  for (let p = current - around; p <= current + around; p++) if (p > 1 && p < total) pages.add(p);
  const sorted = [...pages].sort((a, b) => a - b);
  const out: PageItem[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(p - sorted[i - 1] === 2 ? p - 1 : 'gap');
    out.push(p);
  });
  return out;
}

@Component({
  selector: 'app-paginator',
  standalone: true,
  templateUrl: './paginator.component.html',
  styleUrl: './paginator.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginatorComponent {
  readonly meta = input<PageMeta | null>(null);
  readonly pageSizes = input<readonly number[]>(PAGE_SIZES);
  readonly disabled = input(false);
  readonly pageChange = output<number>();
  readonly limitChange = output<number>();

  readonly range = computed(() => {
    const m = this.meta();
    if (!m || !m.total) return '0 resultados';
    const from = (m.page - 1) * m.limit + 1;
    const to = Math.min(m.page * m.limit, m.total);
    return `${formatNumber(from)}–${formatNumber(to)} de ${formatNumber(m.total)}`;
  });
  readonly pages = computed(() => {
    const m = this.meta();
    return m ? pageWindow(m.page, m.pages) : [];
  });

  go(page: number): void {
    const m = this.meta();
    if (!m || this.disabled() || page < 1 || page > m.pages || page === m.page) return;
    this.pageChange.emit(page);
  }

  changeLimit(value: string): void {
    this.limitChange.emit(Number(value));
  }
}
