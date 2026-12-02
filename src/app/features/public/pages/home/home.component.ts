import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';
import { CountUpDirective } from '../../../../shared/directives/count-up.directive';
import { TiltDirective } from '../../../../shared/directives/tilt.directive';
import { SpotlightDirective } from '../../../../shared/directives/spotlight.directive';
import { ScrollProgressDirective } from '../../../../shared/directives/scroll-progress.directive';

interface Feature { icon: string; title: string; text: string; }
interface Faq { q: string; a: string; }
type Status = 'o' | 'a' | 'v' | 'd';
type Filter = 'all' | Status;
interface Unit {
  i: number; code: string; status: Status; residents: number;
  parking: string; payment: string; requests: number; delay: number;
}

/** 8 columnas x 5 pisos. o=ocupada, a=en alquiler, v=en venta, d=disponible. */
const MAP = 'oooaoovooooaoodooovooaoooooaoovdoooaoooo';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, ScrollRevealDirective, CountUpDirective, TiltDirective, SpotlightDirective, ScrollProgressDirective],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  // ---------- Hero ----------
  readonly audienceWords = ['administradores', 'residentes', 'la portería'];
  readonly wordIndex = signal(0);

  constructor() {
    const id = setInterval(() => this.wordIndex.update((i) => (i + 1) % this.audienceWords.length), 2600);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  // ---------- Funciones ----------
  readonly features: Feature[] = [
    { icon: 'account_balance', title: 'Finanzas y cartera', text: 'Cuotas ordinarias y extraordinarias, intereses de mora, acuerdos de pago, paz y salvos, presupuesto y reportes en Excel y PDF.' },
    { icon: 'qr_code_2', title: 'Visitantes y control de acceso', text: 'Preautoriza visitas con código QR, registra domiciliarios, proveedores y mudanzas, y recibe alertas de ingresos no autorizados.' },
    { icon: 'event_available', title: 'Zonas comunes y reservas', text: 'Calendario de piscina, salón social y BBQ con horarios, reglamento, depósito de garantía y aprobación.' },
    { icon: 'support_agent', title: 'PQRS con seguimiento', text: 'Peticiones, quejas y reclamos con responsable, prioridad, estados y fotos. El residente ve cómo avanza su solicitud.' },
    { icon: 'campaign', title: 'Comunicados que sí se leen', text: 'Envía por app, correo, WhatsApp o notificación push, a todo el conjunto, por torre o por vivienda, con confirmación de lectura.' },
    { icon: 'how_to_vote', title: 'Asambleas y votaciones', text: 'Convocatoria, poderes, quórum por coeficiente de copropiedad, votaciones y actas, pensado para la propiedad horizontal.' },
    { icon: 'build', title: 'Mantenimiento y órdenes de trabajo', text: 'Ascensores, bombas, plantas y piscinas: solicitudes, proveedores, costos e historial de cada intervención.' },
    { icon: 'inventory_2', title: 'Correspondencia y paquetes', text: 'La portería registra cada paquete con foto y el residente recibe el aviso al instante.' },
    { icon: 'folder_open', title: 'Documentos y vencimientos', text: 'Reglamento, actas, pólizas y contratos con permisos, versiones y alertas de vencimiento.' },
  ];

  readonly moreChips = [
    'Vehículos y parqueaderos', 'Mascotas', 'Proveedores y contratos', 'Empleados y turnos',
    'Intervenciones de ascensores', 'Reportes y analítica', 'Roles y permisos personalizados',
  ];
  /** Se repite para que el carrusel infinito nunca deje huecos. */
  readonly marquee = [...this.moreChips, ...this.moreChips, ...this.moreChips, ...this.moreChips];

  // ---------- Mapa interactivo ----------
  readonly statusLabel: Record<Status, string> = { o: 'Ocupada', a: 'En alquiler', v: 'En venta', d: 'Disponible' };

  readonly units: Unit[] = [...MAP].map((s, i) => {
    const status = s as Status;
    const floor = 5 - Math.floor(i / 8);
    const col = (i % 8) + 1;
    const free = status === 'd';
    return {
      i, status,
      code: `${floor}0${col}`,
      residents: free ? 0 : 1 + (i % 4),
      parking: free ? '—' : `P-${100 + i}`,
      payment: free ? '—' : i % 7 === 0 ? 'En mora' : 'Al día',
      requests: i % 6 === 0 ? 1 : 0,
      delay: ((i % 8) + Math.floor(i / 8)) * 35,
    };
  });

  readonly counts: Record<Filter, number> = {
    all: this.units.length,
    o: this.units.filter((u) => u.status === 'o').length,
    a: this.units.filter((u) => u.status === 'a').length,
    v: this.units.filter((u) => u.status === 'v').length,
    d: this.units.filter((u) => u.status === 'd').length,
  };
  readonly filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Todas' }, { key: 'o', label: 'Ocupadas' }, { key: 'a', label: 'Alquiler' },
    { key: 'v', label: 'Venta' }, { key: 'd', label: 'Disponibles' },
  ];

  readonly filter = signal<Filter>('all');
  readonly selected = signal(9);
  readonly selectedUnit = computed(() => this.units[this.selected()]);

  // ---------- Experiencias (pestañas) ----------
  readonly tabs = [
    {
      key: 'admin', icon: 'dashboard', label: 'Administración',
      title: 'Todo el conjunto en un solo panel.',
      text: 'Indicadores del día, finanzas, personal y reportes, con permisos por rol.',
      points: ['Cartera, recaudo y gastos al día', 'Roles y permisos personalizados', 'Reportes en Excel y PDF'],
    },
    {
      key: 'resident', icon: 'smartphone', label: 'Residentes',
      title: 'Un portal pensado para el celular.',
      text: 'Pagar, reservar, invitar visitas y hacer solicitudes sin llamar a nadie.',
      points: ['Pagos y estado de cuenta', 'Reservas de zonas comunes', 'Visitas con código QR'],
    },
    {
      key: 'gate', icon: 'security', label: 'Portería',
      title: 'Ingresos registrados en segundos.',
      text: 'Botones grandes y lector de QR, con alertas de visitantes no autorizados.',
      points: ['Lector de código QR', 'Quién está adentro, en tiempo real', 'Registro de paquetes con foto'],
    },
  ];
  readonly tab = signal(0);
  readonly activeTab = computed(() => this.tabs[this.tab()]);

  // ---------- Pasos ----------
  readonly steps = [
    { n: '1', title: 'Registra tu conjunto', text: 'Datos legales, logo, colores, horarios y cuotas.' },
    { n: '2', title: 'Carga viviendas y residentes', text: 'Torres, apartamentos, propietarios, vehículos y mascotas.' },
    { n: '3', title: 'Empieza a operar', text: 'Cobra, comunica y controla accesos desde el primer día.' },
  ];

  // ---------- Preguntas ----------
  readonly faqs: Faq[] = [
    { q: '¿La información de cada conjunto está separada?', a: 'Sí. Cada conjunto tiene sus datos aislados: un residente de un conjunto nunca puede consultar la información de otro. Las empresas administradoras gestionan varios conjuntos desde una sola cuenta.' },
    { q: '¿Los residentes pueden pagar en línea?', a: 'La plataforma está diseñada para integrarse con pasarelas de pago, de modo que el residente pague su cuota desde el portal. Escríbenos para conocer las pasarelas disponibles.' },
    { q: '¿Sirve para empresas que administran varios conjuntos?', a: 'Sí. Una empresa administradora puede tener varios conjuntos, cada uno con su propia configuración, usuarios y finanzas.' },
    { q: '¿Funciona en el celular?', a: 'Sí. El portal del residente y la portería están pensados primero para el celular y la tableta.' },
    { q: '¿Genera la nómina legal de los empleados?', a: 'Gestiona contratos, turnos, asistencia, novedades y horas extras. La nómina legal colombiana requiere cálculos y controles específicos; consúltanos el alcance para tu caso.' },
    { q: '¿Puedo ver la plataforma antes de contratar?', a: 'Claro. Solicita una demo y te mostramos el sistema funcionando con datos de ejemplo.' },
  ];
  readonly openFaq = signal<number | null>(0);
  toggleFaq(i: number): void { this.openFaq.update((c) => (c === i ? null : i)); }
}