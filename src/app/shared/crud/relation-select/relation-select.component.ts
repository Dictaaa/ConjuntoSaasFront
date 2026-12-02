import {
  Component, DestroyRef, ElementRef, HostListener, OnInit, computed, forwardRef, inject, input, signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { LookupOption, LookupService } from '../lookup.service';
import { RelationSource } from '../resource.models';

let seq = 0;

/**
 * Elegir un registro de otro recurso. Valor del control: el id (o '' si no hay).
 *   modo 'select' → select nativo con el catálogo (torres, categorías)
 *   modo 'search' → buscador con sugerencias mientras se escribe (personas, inmuebles)
 */
@Component({
  selector: 'app-relation-select',
  standalone: true,
  templateUrl: './relation-select.component.html',
  styleUrl: './relation-select.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RelationSelectComponent), multi: true }],
})
export class RelationSelectComponent implements ControlValueAccessor, OnInit {
  private readonly lookup = inject(LookupService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly source = input.required<RelationSource>();
  readonly inputId = input<string>();
  readonly placeholder = input('Buscar…');
  /** Texto de la opción vacía en modo select. */
  readonly emptyLabel = input('— Ninguno —');
  /** Ids que no se ofrecen (ej. la propia torre como "torre padre"). */
  readonly exclude = input<string[]>([]);

  readonly mode = computed(() => this.source().mode ?? 'select');
  readonly listId = `rel-list-${++seq}`;

  readonly value = signal<string>('');
  readonly disabled = signal(false);
  readonly options = signal<LookupOption[]>([]);
  readonly loading = signal(false);
  readonly visibleOptions = computed(() => this.options().filter((o) => !this.exclude().includes(String(o.value))));
  /** El valor guardado no está en el catálogo cargado (registro inactivo o fuera de los primeros 100). */
  readonly missingValue = computed(() => !this.loading() && !!this.value() && !this.options().some((o) => String(o.value) === this.value()));

  // Modo búsqueda
  readonly selectedLabel = signal('');
  readonly term = signal('');
  readonly open = signal(false);
  readonly active = signal(-1);
  private readonly search$ = new Subject<string>();

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    if (this.mode() === 'select') {
      this.loading.set(true);
      this.lookup.options(this.source()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((opts) => {
        this.options.set(opts);
        this.loading.set(false);
      });
      return;
    }
    this.search$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap(() => this.loading.set(true)),
      switchMap((t) => this.lookup.search(this.source(), t).pipe(catchError(() => of([])))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((opts) => {
      this.options.set(opts);
      this.active.set(opts.length ? 0 : -1);
      this.loading.set(false);
    });
  }

  writeValue(v: string | null): void {
    const id = v ? String(v) : '';
    this.value.set(id);
    if (this.mode() !== 'search') return;
    if (!id) { this.selectedLabel.set(''); this.term.set(''); return; }
    const known = this.options().find((o) => o.value === id);
    if (known) { this.selectedLabel.set(known.label); this.term.set(known.label); return; }
    this.lookup.byId(this.source(), id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((o) => {
      if (this.value() !== id) return;
      this.selectedLabel.set(o?.label ?? '');
      this.term.set(o?.label ?? '');
    });
  }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  // ---- modo select
  onSelect(v: string): void {
    this.value.set(v);
    this.onChange(v);
    this.onTouched();
  }

  // ---- modo búsqueda
  onType(t: string): void {
    this.term.set(t);
    this.open.set(true);
    this.search$.next(t);
  }

  onFocus(): void {
    if (this.disabled()) return;
    this.open.set(true);
    if (!this.options().length) this.search$.next(this.value() ? '' : this.term());
  }

  pick(o: LookupOption): void {
    this.value.set(String(o.value));
    this.selectedLabel.set(o.label);
    this.term.set(o.label);
    this.open.set(false);
    this.onChange(String(o.value));
    this.onTouched();
  }

  clear(): void {
    this.value.set('');
    this.selectedLabel.set('');
    this.term.set('');
    this.onChange('');
    this.onTouched();
    this.search$.next('');
  }

  onKey(e: KeyboardEvent): void {
    const list = this.visibleOptions();
    if (e.key === 'ArrowDown') { e.preventDefault(); this.open.set(true); this.active.set(Math.min(this.active() + 1, list.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.active.set(Math.max(this.active() - 1, 0)); }
    else if (e.key === 'Enter' && this.open() && list[this.active()]) { e.preventDefault(); this.pick(list[this.active()]); }
    else if (e.key === 'Escape') { this.close(); }
  }

  /** Al salir sin elegir, vuelve a mostrar la opción elegida (no deja texto suelto). */
  close(): void {
    this.open.set(false);
    this.term.set(this.selectedLabel());
    this.onTouched();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close();
  }
}
