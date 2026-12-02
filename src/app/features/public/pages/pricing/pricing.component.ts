
import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Plan {
  id: string;
  name: string;
  tagline: string;
  monthly: number | null;
  highlight?: boolean;
  cta: string;
  features: string[];
}

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss'
})
export class PricingComponent {

  readonly plans: Plan[] = [
    {
      id: 'esencial',
      name: 'Esencial',
      tagline: 'Para conjuntos pequeños que quieren ordenarse.',
      monthly: 149000,
      cta: 'Solicitar demo',
      features: [
        'Hasta 100 viviendas',
        'Residentes y propietarios',
        'Cuotas y cartera',
        'Comunicados por app y correo',
        'PQRS',
        'Portal del residente'
      ]
    },
    {
      id: 'profesional',
      name: 'Profesional',
      tagline: 'Control total de portería, reservas y finanzas.',
      monthly: 299000,
      highlight: true,
      cta: 'Solicitar demo',
      features: [
        'Hasta 400 viviendas',
        'Todo lo de Esencial',
        'Visitantes con código QR',
        'Zonas comunes y reservas',
        'Mantenimiento y órdenes de trabajo',
        'Mapa interactivo',
        'Comunicados por WhatsApp',
        'Asambleas y votaciones'
      ]
    },
    {
      id: 'empresas',
      name: 'Empresas',
      tagline: 'Para administradoras con varios conjuntos.',
      monthly: null,
      cta: 'Hablar con ventas',
      features: [
        'Conjuntos y viviendas a medida',
        'Todo lo de Profesional',
        'Panel de la empresa administradora',
        'Roles y permisos personalizados',
        'Talento humano y turnos',
        'Acompañamiento en la puesta en marcha'
      ]
    }
  ];

  readonly billing = signal<'mensual' | 'anual'>('mensual');

  readonly ANNUAL_MONTHS_PAID = 10;

  readonly isAnnual = computed(() => this.billing() === 'anual');

  price(plan: Plan): string {
    if (plan.monthly === null) {
      return 'A medida';
    }

    const value = this.isAnnual()
      ? Math.round((plan.monthly * this.ANNUAL_MONTHS_PAID) / 12)
      : plan.monthly;

    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0
    }).format(value);
  }

  readonly included = [
    'Datos aislados por conjunto',
    'Actualizaciones incluidas',
    'Roles y permisos',
    'Acceso desde celular y computador'
  ];

  readonly faqs = [
    {
      q: '¿Puedo cambiar de plan después?',
      a: 'Sí, puedes subir o bajar de plan cuando tu conjunto lo necesite.'
    },
    {
      q: '¿Hay costo de implementación?',
      a: 'Cuéntanos tu caso en el formulario de contacto y te enviamos una propuesta clara.'
    },
    {
      q: '¿Los precios incluyen IVA?',
      a: 'Te confirmamos el detalle tributario en la propuesta comercial.'
    }
  ];
}
