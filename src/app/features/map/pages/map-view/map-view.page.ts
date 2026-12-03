import { Component, ElementRef, OnDestroy, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { ApiService } from '../../../../core/http/api.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { MapShapeComponent } from '../../components/map-shape/map-shape.component';
import { fitZoom, nextZoom } from '../../map-dom';
import { LAYER_TYPES, MapElement, MapLayer, VIEW_MODES, ViewMode, displayLabel, entityFacts, entityLink, fromApi, legend, sortByZ, typeDef, viewFill } from '../../map.models';

/**
 * Vista del plano con el estado en vivo de lo que representa (ocupación, cartera, zonas en uso). Sirve a la administración
 * (/admin/propiedades/mapa/:id) y al portal (/portal/mapa[/:id], donde resalta las viviendas del usuario).
 */
@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [FormsModule, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, MapShapeComponent],
  templateUrl: './map-view.page.html',
  styleUrl: '../map-pages.scss',
})
export class MapViewPage implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly perms = inject(PermissionsService);

  /** Parámetro de la ruta (withComponentInputBinding). Sin él, el primer plano activo. */
  readonly id = input<string | undefined>();
  /** data.area de la ruta. */
  readonly area = input<'admin' | 'portal'>('admin');

  readonly layers = signal<{ id: string; name: string; layerType: string }[] | null>(null);
  readonly layer = signal<MapLayer | null>(null);
  readonly error = signal<string | null>(null);
  readonly bgUrl = signal<string | null>(null);
  readonly selectedKey = signal<string | null>(null);
  readonly zoom = signal(1);
  readonly search = signal('');
  readonly mode = signal<ViewMode>('occupancy');

  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  readonly base = computed(() => (this.area() === 'portal' ? '/portal/mapa' : '/admin/propiedades/mapa'));
  readonly staff = computed(() => this.area() === 'admin');
  readonly canSeeArrears = computed(() => this.staff() && this.perms.can('invoices.view'));
  readonly modes = computed(() => (Object.keys(VIEW_MODES) as ViewMode[])
    .filter((m) => (m === 'arrears' ? this.canSeeArrears() : m === 'mine' ? this.area() === 'portal' : true))
    .map((m) => ({ value: m, label: VIEW_MODES[m] })));
  readonly elements = computed(() => sortByZ(this.layer()?.elements ?? []).filter((e) => e.isVisible));
  readonly legend = computed(() => legend(this.mode()));
  readonly selected = computed(() => this.elements().find((e) => e.key === this.selectedKey()) ?? null);
  readonly matches = computed(() => {
    const q = this.search().trim().toLowerCase();
    return q ? new Set(this.elements().filter((e) => displayLabel(e).toLowerCase().includes(q)).map((e) => e.key)) : null;
  });
  readonly canDesign = computed(() => this.staff() && !!this.layer()?.canEdit && this.perms.can('map.update'));
  readonly layerSubtitle = computed(() => { const l = this.layer(); return l ? ((LAYER_TYPES as Partial<Record<string, string>>)[l.layerType] ?? null) : null; });

  readonly fillOf = (e: MapElement) => viewFill(e, this.mode());
  readonly title = (e: MapElement) => displayLabel(e) || typeDef(e.elementType).label;
  readonly typeLabel = (e: MapElement) => typeDef(e.elementType).label;
  readonly facts = (e: MapElement) => entityFacts(e, this.canSeeArrears());
  readonly linkOf = (e: MapElement) => entityLink(e, this.area());

  constructor() {
    effect(() => {
      const area = this.area();
      untracked(() => {
        this.mode.set(area === 'portal' ? 'mine' : 'occupancy');
        this.loadLayers();
      });
    });
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.load(id) : null));
    });
  }

  ngOnDestroy(): void {
    this.revokeBg();
  }

  private loadLayers(): void {
    this.api.list<any>('/map/layers', { isActive: true, limit: 100, sort: 'sortOrder:asc' }).subscribe({
      next: (p) => {
        this.layers.set(p.data);
        // Sin plano en la ruta: el primero.
        if (!this.id() && p.data.length) this.router.navigate([this.base(), p.data[0].id], { replaceUrl: true });
      },
      error: () => this.layers.set([]),
    });
  }

  load(id: string): void {
    this.layer.set(null);
    this.error.set(null);
    this.selectedKey.set(null);
    this.api.get<any>(`/map/layers/${id}`).subscribe({
      next: (l) => {
        const layer: MapLayer = { ...l, canvasWidth: Number(l.canvasWidth), canvasHeight: Number(l.canvasHeight), elements: (l.elements ?? []).map(fromApi) };
        this.layer.set(layer);
        this.loadBackground(layer);
        queueMicrotask(() => this.fit());
      },
      error: () => this.error.set('No se pudo cargar el plano.'),
    });
  }

  private loadBackground(l: MapLayer): void {
    this.revokeBg();
    if (!l.backgroundFileId) return;
    this.api.blob(`/map/layers/${l.id}/background`).subscribe({ next: (res) => this.bgUrl.set(URL.createObjectURL(res.body ?? new Blob())), error: () => this.bgUrl.set(null) });
  }

  private revokeBg(): void {
    const u = this.bgUrl();
    if (u) URL.revokeObjectURL(u);
    this.bgUrl.set(null);
  }

  fit(): void {
    const l = this.layer(), el = this.stage()?.nativeElement;
    if (l && el) this.zoom.set(fitZoom(el.clientWidth - 16, l.canvasWidth));
  }
  zoomBy(dir: 1 | -1): void { this.zoom.update((z) => nextZoom(z, dir)); }

  select(e: MapElement, ev?: Event): void {
    ev?.stopPropagation();
    if (e.isClickable) this.selectedKey.set(e.key);
  }

  onKey(e: MapElement, ev: KeyboardEvent): void {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      this.select(e);
    }
  }

  goTo(id: string): void {
    if (id && id !== this.id()) this.router.navigate([this.base(), id]);
  }
}
