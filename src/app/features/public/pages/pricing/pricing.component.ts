import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';

/** Plan tal como lo entrega GET /public/plans (solo los visibles y disponibles, ya ordenados). */
interface PublicPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceMonthly: number | null;
  priceAnnual: number | null;
  currency: string | null;
  maxComplexes: number | null;
  maxUnits: number | null;
  maxUsers: number | null;
  maxStorageMb: number | null;
  trialDays: number | null;
  features: { key: string; name: string; limitValue: number | null }[];
}

/** Lo que pinta cada tarjeta. */
interface PlanCard {
  plan: PublicPlan;
  custom: boolean;
  highlight: boolean;
  cta: string;
  bullets: string[];
}

const fmtInt = (n: number) => new Intl.NumberFormat('es-CO').format(n);

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
})
export class PricingComponent {
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly failed = signal(false);
  private readonly plans = signal<PublicPlan[]>([]);

  readonly billing = signal<'mensual' | 'anual'>('mensual');
  readonly isAnnual = computed(() => this.billing() === 'anual');

  /** Mayor ahorro del pago anual frente a 12 mensualidades (para la etiqueta del selector). */
  readonly annualSaving = computed(() => {
    const pcts = this.plans()
      .filter((p) => this.isPriced(p) && p.priceAnnual !== null)
      .map((p) => 1 - p.priceAnnual! / (p.priceMonthly! * 12));
    const max = Math.max(0, ...pcts);
    return max >= 0.01 ? Math.round(max * 100) : 0;
  });

  /** El selector mensual/anual solo tiene sentido si algún plan tiene precio anual. */
  readonly hasAnnual = computed(() => this.plans().some((p) => this.isPriced(p) && p.priceAnnual !== null));

  readonly cards = computed<PlanCard[]>(() => {
    const list = this.plans();
    // Se destaca el plan del medio cuando hay tres o más (el "Más elegido" típico).
    const featured = list.length >= 3 ? Math.floor(list.length / 2) : -1;
    return list.map((plan, i) => {
      const custom = !this.isPriced(plan);
      return { plan, custom, highlight: i === featured, cta: custom ? 'Hablar con ventas' : 'Solicitar demo', bullets: this.bullets(plan) };
    });
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.get<PublicPlan[]>('/public/plans', undefined, { silent: true }).subscribe({
      next: (plans) => { this.plans.set(plans ?? []); this.loading.set(false); },
      error: () => { this.failed.set(true); this.loading.set(false); },
    });
  }

  /** Sin precio (o en 0): se muestra "A medida" y se habla con ventas. */
  private isPriced(p: PublicPlan): boolean {
    return p.priceMonthly !== null && p.priceMonthly > 0;
  }

  /** Precio por mes a mostrar: en anual, el valor anual repartido en 12 meses (si no hay anual, el mensual). */
  price(card: PlanCard): string {
    if (card.custom) return 'A medida';
    const p = card.plan;
    const value = this.isAnnual() && p.priceAnnual !== null ? p.priceAnnual / 12 : p.priceMonthly!;
    return this.money(value, p.currency);
  }

  /** Nota bajo el precio en modo anual: total que se paga al año. */
  annualNote(card: PlanCard): string | null {
    if (card.custom || !this.isAnnual()) return null;
    const p = card.plan;
    const total = p.priceAnnual ?? p.priceMonthly! * 12;
    return `${this.money(total, p.currency)} facturado una vez al año.`;
  }

  private money(value: number, currency: string | null): string {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: currency || 'COP', maximumFractionDigits: 0 }).format(value);
  }

  /** Límites del plan + funcionalidades incluidas. */
  private bullets(p: PublicPlan): string[] {
    const out: string[] = [];
    if (p.trialDays) out.push(`${p.trialDays} días de prueba gratis`);
    out.push(p.maxComplexes === null ? 'Conjuntos ilimitados' : p.maxComplexes === 1 ? '1 conjunto' : `Hasta ${fmtInt(p.maxComplexes)} conjuntos`);
    out.push(p.maxUnits === null ? 'Viviendas ilimitadas' : `Hasta ${fmtInt(p.maxUnits)} viviendas`);
    if (p.maxUsers !== null) out.push(`Hasta ${fmtInt(p.maxUsers)} usuarios administrativos`);
    if (p.maxStorageMb !== null) out.push(`${p.maxStorageMb >= 1024 ? `${fmtInt(Math.round(p.maxStorageMb / 1024))} GB` : `${fmtInt(p.maxStorageMb)} MB`} de almacenamiento`);
    for (const f of p.features ?? []) out.push(f.name);
    return out;
  }

  readonly included = [
    'Datos aislados por conjunto',
    'Actualizaciones incluidas',
    'Roles y permisos',
    'Acceso desde celular y computador',
  ];

  readonly faqs = [
    { q: '¿Puedo cambiar de plan después?', a: 'Sí, puedes subir o bajar de plan cuando tu conjunto lo necesite.' },
    { q: '¿Hay costo de implementación?', a: 'Cuéntanos tu caso en el formulario de contacto y te enviamos una propuesta clara.' },
    { q: '¿Los precios incluyen IVA?', a: 'Te confirmamos el detalle tributario en la propuesta comercial.' },
  ];
}
