import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComplexContextService } from '../../../../core/context/complex-context.service';
import { PermissionsService } from '../../../../core/context/permissions.service';
import { PlanFeaturesService } from '../../../../core/context/plan-features.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ApiService } from '../../../../core/http/api.service';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { DashShortcut, DashboardResponse, DashboardWidget, visibleWidgets } from '../../dashboard.models';

/**
 * Tablero configurable: pide `endpoint` y dibuja los bloques de `widgets` que el backend devolvió (indicadores + lista),
 * con los accesos rápidos permitidos arriba. Lo usan el inicio de la administración y el del portal.
 */
@Component({
  selector: 'app-dashboard-view',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatCardComponent, LoadingComponent],
  template: `
    <app-page-header [title]="greeting()" [subtitle]="subtitle()">
      @for (s of shortcuts(); track s.link) {
        <a class="btn btn-outline" [routerLink]="s.link"><span class="material-symbols-outlined" aria-hidden="true">{{ s.icon }}</span>{{ s.label }}</a>
      }
    </app-page-header>

    @if (loading()) {
      <app-loading />
    } @else if (error()) {
      <div class="card card-body muted">No se pudo cargar el resumen. <button type="button" class="btn btn-sm btn-outline" (click)="load()">Reintentar</button></div>
    } @else {
      @if (intro()) { <p class="intro muted">{{ intro() }}</p> }
      <div class="grid">
        @for (w of cards(); track w.widget.key) {
          <section class="card block" [class.wide]="w.widget.wide">
            <header class="card-header head">
              <h2><span class="material-symbols-outlined" aria-hidden="true">{{ w.widget.icon }}</span>{{ w.widget.title }}</h2>
              @if (w.widget.link) { <a [routerLink]="w.widget.link" class="more">Ver todo</a> }
            </header>
            <div class="card-body">
              @if (w.stats.length) {
                <div class="stats">
                  @for (s of w.stats; track s.label) {
                    <app-stat-card [label]="s.label" [value]="s.value" [tone]="s.tone ?? 'neutral'" [hint]="s.hint ?? null" [link]="s.link ?? null" />
                  }
                </div>
              }
              @if (w.items.length) {
                <ul class="items">
                  @for (i of w.items; track $index) {
                    <li>
                      @if (i.link) { <a [routerLink]="i.link">{{ i.title }}</a> } @else { <span>{{ i.title }}</span> }
                      <span class="meta">
                        @if (i.badge) { <span class="badge" [attr.data-tone]="i.badge.tone">{{ i.badge.label }}</span> }
                        @if (i.meta) { <small class="muted">{{ i.meta }}</small> }
                      </span>
                    </li>
                  }
                </ul>
              }
              @if (!w.stats.length && !w.items.length) { <p class="muted">{{ w.widget.empty ?? 'Sin novedades.' }}</p> }
            </div>
          </section>
        } @empty {
          <div class="card card-body muted">{{ emptyMessage() }}</div>
        }
      </div>
    }
  `,
  styleUrl: './dashboard-view.component.scss',
})
export class DashboardViewComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly perms = inject(PermissionsService);
  private readonly plan = inject(PlanFeaturesService);
  private readonly session = inject(SessionService);
  private readonly ctx = inject(ComplexContextService);

  readonly endpoint = input.required<string>();
  readonly widgets = input.required<DashboardWidget[]>();
  readonly shortcutList = input<DashShortcut[]>([], { alias: 'shortcuts' });
  readonly emptyMessage = input('Aún no hay información para mostrarte aquí.');
  /** Texto bajo el saludo según la respuesta (ej. "Tienes 2 viviendas"). */
  readonly introFn = input<((r: DashboardResponse) => string | null) | null>(null, { alias: 'intro' });
  /** Subtítulo fijo (ej. "Plataforma"); por defecto, el conjunto activo. */
  readonly subtitleText = input<string | null>(null, { alias: 'subtitle' });

  readonly data = signal<DashboardResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly cards = computed(() => visibleWidgets(this.widgets(), this.data()?.blocks));
  readonly shortcuts = computed(() => this.shortcutList().filter((s) =>
    this.perms.can(s.permission ?? null) && (!s.feature || this.plan.enabled(s.feature)) && !(s.writes && this.plan.isReadOnly())));
  readonly greeting = computed(() => {
    const name = this.session.user()?.firstName;
    const h = new Date().getHours();
    const hello = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    return name ? `${hello}, ${name}` : hello;
  });
  readonly subtitle = computed(() => this.subtitleText() ?? this.ctx.active()?.complex?.name ?? null);
  readonly intro = computed(() => {
    const d = this.data(), f = this.introFn();
    return d && f ? f(d) : null;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.api.get<DashboardResponse>(this.endpoint()).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }
}
