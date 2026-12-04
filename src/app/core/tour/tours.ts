import { TourArea, TourDef } from './tour.models';

/**
 * Recorridos guiados de cada área. Solo datos: el orden de los pasos es el orden en que se muestran, y los pasos
 * sin permiso o sin la funcionalidad del plan se omiten. Para agregar un paso basta con marcar el elemento con
 * `data-tour="..."` y escribirlo aquí.
 */
const HELP_STEP = {
  target: 'help',
  icon: 'help',
  title: 'Vuelve a ver esta guía cuando quieras',
  text: 'Este botón repite el recorrido. ¡Eso es todo, ya puedes empezar!',
};

const ADMIN_TOUR: TourDef = {
  area: 'admin',
  version: 1,
  steps: [
    {
      icon: 'waving_hand',
      title: 'Bienvenido a la administración de tu conjunto',
      text: 'En un minuto te mostramos dónde está cada cosa y en qué orden configurar todo. Puedes saltar la guía cuando quieras.',
    },
    {
      target: 'context', icon: 'apartment',
      title: 'El conjunto en el que trabajas',
      text: 'Todo lo que ves y registras es de este conjunto. Si administras varios, aquí puedes cambiar de uno a otro.',
    },
    {
      target: 'nav:/admin', icon: 'space_dashboard',
      title: 'Inicio: tu resumen del día',
      text: 'Recaudo, cartera, visitas, PQRS y pendientes de un vistazo.',
    },
    {
      target: 'nav:/admin/propiedades', icon: 'apartment', permission: 'units.view',
      title: 'Paso 1 · Crea torres e inmuebles',
      text: 'Todo parte de aquí: registra las torres, pisos y apartamentos o casas. Facturas, visitas y reservas se asocian a un inmueble.',
    },
    {
      target: 'nav:/admin/personas', icon: 'group', permission: 'persons.view',
      title: 'Paso 2 · Registra propietarios y residentes',
      text: 'Asígnalos a su inmueble. Con su correo podrán entrar al portal para ver sus pagos, autorizar visitas y hacer reservas.',
    },
    {
      target: 'nav:/admin/finanzas/conceptos', icon: 'request_quote', permission: 'invoices.view',
      title: 'Paso 3 · Define cuotas y tarifas',
      text: 'Crea los conceptos de cobro (administración, parqueadero, cuota extraordinaria…) y cuánto paga cada inmueble.',
    },
    {
      target: 'nav:/admin/finanzas/facturas', icon: 'receipt_long', permission: 'invoices.view',
      title: 'Paso 4 · Factura y registra pagos',
      text: 'Genera la facturación del mes en un clic, registra los pagos y consulta en Cartera quién está en mora.',
    },
    {
      target: 'nav:/admin/porteria', icon: 'badge', permission: ['visitors.view', 'access.view'],
      title: 'Portería',
      text: 'Visitas autorizadas con código QR, ingresos y salidas, y alertas. El portero trabaja desde su propia pantalla.',
    },
    {
      target: 'nav:/admin/zonas-comunes', icon: 'deck', permission: ['common_areas.view', 'reservations.view'],
      title: 'Zonas comunes',
      text: 'Configura el salón social, la piscina o el BBQ con sus horarios y tarifas; los residentes reservan desde el portal.',
    },
    {
      target: 'nav:/admin/comunicados', icon: 'campaign', permission: 'announcements.view',
      title: 'Comunicados',
      text: 'Envía avisos a todo el conjunto, a una torre o a un grupo, por la app y por correo.',
    },
    {
      target: 'nav:/admin/pqrs', icon: 'support_agent', permission: 'pqrs.view',
      title: 'PQRS',
      text: 'Peticiones, quejas y reclamos de los residentes, con responsable, seguimiento y tiempos de respuesta.',
    },
    {
      target: 'nav:/admin/asambleas', icon: 'gavel', permission: 'assemblies.view', feature: 'assemblies',
      title: 'Asambleas y votaciones',
      text: 'Convoca, controla el quórum por coeficiente y vota en vivo.',
    },
    {
      target: 'nav:/admin/personas/usuarios', icon: 'manage_accounts', permission: 'users.view',
      title: 'Paso 5 · Invita a tu equipo',
      text: 'Da acceso al contador, al portero o al consejo con el rol adecuado; cada uno ve solo lo que le corresponde.',
    },
    {
      target: 'notifications', icon: 'notifications',
      title: 'Notificaciones',
      text: 'Aquí te avisamos de pagos, PQRS nuevas, reservas por aprobar y más.',
    },
    {
      target: 'nav:/admin/ayuda',
      icon: 'help_center',
      title: 'Centro de ayuda',
      text: 'Guías con imágenes de cómo hacer cada cosa. En las que dicen «Hazlo conmigo» te acompañamos paso a paso en la pantalla real.',
    },
    HELP_STEP,
  ],
};

const PLATFORM_TOUR: TourDef = {
  area: 'platform',
  version: 1,
  steps: [
    {
      icon: 'waving_hand',
      title: 'Consola de la plataforma',
      text: 'Desde aquí administras todo el SaaS: planes, empresas clientes, sus conjuntos y sus suscripciones.',
    },
    {
      target: 'nav:/platform', icon: 'space_dashboard',
      title: 'Resumen',
      text: 'Ingresos mensuales, empresas activas y suscripciones en prueba, en mora o por vencer.',
    },
    {
      target: 'nav:/platform/planes', icon: 'sell',
      title: 'Paso 1 · Define tus planes',
      text: 'Precio mensual y anual, límites (conjuntos, viviendas, usuarios) y funcionalidades. Los marcados como "Visibles" salen en la página de precios.',
    },
    {
      target: 'nav:/platform/empresas', icon: 'business',
      title: 'Paso 2 · Registra la empresa cliente',
      text: 'Crea la empresa administradora con su plan inicial e invita a su administrador. Desde su detalle puedes suspenderla.',
    },
    {
      target: 'nav:/platform/conjuntos', icon: 'apartment',
      title: 'Paso 3 · Crea sus conjuntos',
      text: 'Cada conjunto pertenece a una empresa. Invita al administrador del conjunto para que empiece a configurarlo.',
    },
    {
      target: 'nav:/platform/suscripciones', icon: 'workspace_premium',
      title: 'Suscripciones',
      text: 'Activa, renueva, cambia de plan o cancela. Al vencer hay unos días de gracia antes de cortar el servicio.',
    },
    {
      target: 'nav:/platform/usuarios', icon: 'manage_accounts',
      title: 'Usuarios de la plataforma',
      text: 'Consulta los usuarios de todo el SaaS y da acceso a otros superadministradores.',
    },
    HELP_STEP,
  ],
};

const PORTAL_TOUR: TourDef = {
  area: 'portal',
  version: 1,
  steps: [
    {
      icon: 'waving_hand',
      title: 'Bienvenido a tu portal',
      text: 'Desde aquí manejas todo lo de tu vivienda sin llamar a la administración. Te mostramos lo principal.',
    },
    {
      target: 'nav:/portal/pagos', icon: 'payments', permission: 'invoices.view',
      title: 'Tus pagos',
      text: 'Consulta tu estado de cuenta, tus facturas y los pagos que has hecho.',
    },
    {
      target: 'nav:/portal/visitantes', icon: 'person_add', permission: 'visitors.view',
      title: 'Autoriza visitas',
      text: 'Registra a tu visitante y compártele el código QR: en portería lo escanean y entra sin llamadas.',
    },
    {
      target: 'nav:/portal/reservas', icon: 'event', permission: 'reservations.view',
      title: 'Reserva zonas comunes',
      text: 'Mira la disponibilidad del salón social, BBQ o piscina y reserva en segundos.',
    },
    {
      target: 'nav:/portal/pqrs', icon: 'forum', permission: 'pqrs.view',
      title: 'Peticiones y reclamos',
      text: 'Escribe a la administración y sigue la respuesta de tu PQRS.',
    },
    {
      target: 'nav:/portal/comunicados', icon: 'campaign', permission: 'announcements.view',
      title: 'Comunicados',
      text: 'Los avisos de la administración llegan aquí.',
    },
    {
      target: 'notifications', icon: 'notifications',
      title: 'Notificaciones',
      text: 'Te avisamos cuando llega tu visitante, un paquete o una respuesta.',
    },
    {
      target: 'nav:/portal/ayuda',
      icon: 'help_center',
      title: 'Centro de ayuda',
      text: 'Guías con imágenes de cómo hacer cada cosa. En las que dicen «Hazlo conmigo» te acompañamos paso a paso en la pantalla real.',
    },
    HELP_STEP,
  ],
};

const GATE_TOUR: TourDef = {
  area: 'gate',
  version: 1,
  steps: [
    {
      icon: 'waving_hand',
      title: 'Pantalla de portería',
      text: 'Está pensada para usarse rápido desde una tablet o el computador de la portería.',
    },
    {
      target: 'nav:/gate/escaner', icon: 'qr_code_scanner', permission: 'visitors.check_in',
      title: 'Escanea el QR',
      text: 'Si el residente autorizó la visita, escanea el código del visitante y registra su ingreso al instante.',
    },
    {
      target: 'nav:/gate/visitas/nuevo', icon: 'person_add', permission: 'visitors.create',
      title: 'Registra una visita',
      text: 'Para visitantes sin código: anota sus datos y el inmueble al que va.',
    },
    {
      target: 'nav:/gate/dentro', icon: 'groups', permission: 'visitors.check_in',
      title: 'Quién está dentro',
      text: 'Los visitantes que siguen en el conjunto. Marca su salida cuando se vayan.',
    },
    {
      target: 'nav:/gate/alertas', icon: 'notification_important', permission: 'access.view',
      title: 'Alertas',
      text: 'Avisos que requieren atención en portería.',
    },
    HELP_STEP,
  ],
};

export const TOURS: Record<TourArea, TourDef> = {
  admin: ADMIN_TOUR,
  platform: PLATFORM_TOUR,
  portal: PORTAL_TOUR,
  gate: GATE_TOUR,
};
