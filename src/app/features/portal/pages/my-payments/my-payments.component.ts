import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { UnitStatementComponent } from '../../../finance/components/unit-statement/unit-statement.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { MyUnit } from '../my-property/my-property.component';

/**
 * Mis pagos: estado de cuenta de cada vivienda del usuario (el mismo componente de la administración, en modo portal).
 * Con varias viviendas se escoge cuál; la elegida queda en ?unitId= para poder enlazarla.
 */
@Component({
  selector: 'app-my-payments',
  standalone: true,
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, UnitStatementComponent],
  template: `
    <app-page-header title="Mis pagos" subtitle="Saldo, facturas pendientes y últimos pagos">
      @if ((units()?.length ?? 0) > 1) {
        <label class="pick">Vivienda
          <select class="form-control" [value]="selectedId()" (change)="select($any($event.target).value)">
            @for (u of units(); track u.id) { <option [value]="u.id">{{ u.code }}</option> }
          </select>
        </label>
      }
    </app-page-header>
    @if (units() === null) {
      <app-loading />
    } @else if (!selectedId()) {
      <div class="card"><app-empty-state icon="payments" title="Sin viviendas asociadas" message="Cuando la administración te asocie a tu inmueble verás aquí tu estado de cuenta." /></div>
    } @else {
      <app-unit-statement [unitId]="selectedId()!" [portal]="true" />
    }
  `,
  styles: `.pick { display: inline-flex; align-items: center; gap: var(--space-2); }`,
})
export class MyPaymentsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly units = signal<MyUnit[] | null>(null);
  private readonly wanted = signal<string | null>(this.route.snapshot.queryParamMap.get('unitId'));
  readonly selectedId = computed(() => {
    const list = this.units() ?? [];
    return list.find((u) => u.id === this.wanted())?.id ?? list[0]?.id ?? null;
  });

  ngOnInit(): void {
    this.api.list<MyUnit>('/me/units').subscribe({ next: (p) => this.units.set(p.data), error: () => this.units.set([]) });
  }

  select(id: string): void {
    this.wanted.set(id);
    this.router.navigate([], { relativeTo: this.route, queryParams: { unitId: id }, replaceUrl: true });
  }
}
