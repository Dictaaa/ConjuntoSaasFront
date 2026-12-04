import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND, whatsappLink } from '../../../../core/brand';
import { TourService } from '../../../../core/tour/tour.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { Guide, HelpArea } from '../../help.models';
import { HelpService } from '../../help.service';

interface Category { name: string; guides: Guide[]; }

/** /admin/ayuda y /portal/ayuda: por dónde empezar, buscador y todas las guías por categoría. */
@Component({
  selector: 'app-help-center',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  templateUrl: './help-center.page.html',
  styleUrl: './help-center.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelpCenterPage {
  /** Llega de data.area de la ruta. */
  readonly area = input<HelpArea>('admin');

  readonly help = inject(HelpService);
  private readonly tour = inject(TourService);

  readonly query = signal('');
  readonly brand = BRAND;
  readonly whatsapp = whatsappLink('Hola, necesito ayuda con Habirah');

  readonly startHere = computed(() => this.help.startHere(this.area()));
  readonly progress = computed(() => {
    const list = this.startHere();
    const done = list.filter((g) => this.help.done().has(g.id)).length;
    return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  });
  /** Siguiente guía sin completar de "Empieza aquí". */
  readonly nextUp = computed(() => this.startHere().find((g) => !this.help.done().has(g.id)) ?? null);

  readonly results = computed(() => this.help.search(this.area(), this.query()));
  readonly categories = computed<Category[]>(() => {
    const map = new Map<string, Guide[]>();
    for (const g of this.results()) map.set(g.category, [...(map.get(g.category) ?? []), g]);
    return [...map].map(([name, guides]) => ({ name, guides }));
  });

  readonly base = computed(() => `/${this.area()}/ayuda`);

  onSearch(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
  }

  /** Repite el recorrido general de la pantalla (el mismo del botón ?). */
  replayTour(): void {
    this.tour.start(this.area());
  }

  doWithMe(g: Guide, e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.tour.startTask(g.id);
  }
}
