import { ChangeDetectionStrategy, Component, OnDestroy, effect, input, output, signal, untracked } from '@angular/core';

/**
 * Campo de búsqueda con espera (debounce): emite `search` cuando el usuario deja de escribir,
 * al presionar Enter o al limpiar.
 *   <app-search-bar placeholder="Buscar por código o propietario" [value]="list.query().search ?? ''"
 *                   (search)="list.setSearch($event)" />
 */
@Component({
  selector: 'app-search-bar',
  standalone: true,
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBarComponent implements OnDestroy {
  readonly value = input('');
  readonly placeholder = input('Buscar…');
  readonly label = input('Buscar');
  readonly debounce = input(350);
  readonly search = output<string>();

  readonly term = signal('');
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastEmitted = '';

  constructor() {
    // Si el valor cambia desde afuera (p. ej. "limpiar filtros"), lo refleja en el campo.
    effect(() => {
      const v = this.value();
      untracked(() => { this.term.set(v); this.lastEmitted = v; });
    }, { allowSignalWrites: true });
  }

  onInput(v: string): void {
    this.term.set(v);
    this.schedule();
  }

  submit(): void {
    this.flush();
  }

  clear(): void {
    this.term.set('');
    this.flush();
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.debounce());
  }

  private flush(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    const v = this.term().trim();
    if (v === this.lastEmitted) return;
    this.lastEmitted = v;
    this.search.emit(v);
  }
}
