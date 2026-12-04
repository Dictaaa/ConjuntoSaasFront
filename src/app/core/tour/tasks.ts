import { TaskTour } from './tour.models';

/**
 * Tutoriales "Hazlo conmigo": llevan al usuario por las pantallas reales y le señalan cada botón y campo.
 * Los elementos se marcan con data-tour en el motor de pantallas:
 *   create (botón Nuevo), action:<clave> (acciones), field:<clave> (campos), save (Guardar),
 *   action-submit (botón del formulario de una acción), table, search, tabs, nav:<ruta> (menú).
 * `click: true` = el usuario pulsa el elemento resaltado y el tutorial avanza solo.
 * El mismo id se usa en el Centro de ayuda (instructivo ilustrado) y en el asistente virtual.
 */
export const TASK_TOURS: TaskTour[] = [
  // ============================== ADMINISTRACIÓN ==============================
  {
    id: 'crear-inmuebles', area: 'admin', title: 'Crear torres e inmuebles', permission: 'units.create',
    steps: [
      {
        route: '/admin/propiedades/torres', target: 'create', click: true, icon: 'domain',
        title: 'Primero, las torres o bloques',
        text: 'Pulsa el botón resaltado para crear tu primera torre (o bloque, o etapa). Si tu conjunto es de casas sin torres, puedes saltar a los inmuebles.',
      },
      { target: 'field:code', icon: 'tag', title: 'Un código corto', text: 'Escribe un código para identificarla, por ejemplo T1 o B2.' },
      { target: 'field:name', icon: 'edit', title: 'Su nombre', text: 'El nombre que verán todos, por ejemplo "Torre 1".' },
      { target: 'save', icon: 'save', title: 'Guarda la torre', text: 'Pulsa crear. Repite con cada torre y luego pulsa Siguiente para crear los inmuebles.' },
      {
        route: '/admin/propiedades', target: 'create', click: true, icon: 'apartment',
        title: 'Ahora, los inmuebles',
        text: 'Pulsa el botón resaltado para crear un apartamento, casa, local o parqueadero.',
      },
      { target: 'field:buildingId', icon: 'domain', title: '¿En qué torre está?', text: 'Elige la torre a la que pertenece.' },
      { target: 'field:code', icon: 'tag', title: 'Número del inmueble', text: 'Por ejemplo 502. Así lo verás en facturas, visitas y reservas.' },
      { target: 'save', icon: 'task_alt', title: '¡Guárdalo!', text: 'Pulsa crear y repite con los demás inmuebles. El siguiente paso es registrar a las personas.' },
    ],
  },
  {
    id: 'registrar-personas', area: 'admin', title: 'Registrar propietarios y residentes', permission: 'persons.create',
    steps: [
      { route: '/admin/personas', target: 'create', click: true, icon: 'person_add', title: 'Nueva persona', text: 'Pulsa el botón resaltado para registrar a un propietario o residente.' },
      { target: 'field:firstName', icon: 'badge', title: 'Nombre', text: 'Escribe sus nombres y apellidos en los campos de esta sección.' },
      { target: 'field:documentNumber', icon: 'id_card', title: 'Documento', text: 'Su número de documento: evita registrar dos veces a la misma persona.' },
      { target: 'field:email', icon: 'mail', title: 'Correo', text: 'Con su correo podrá entrar al portal de residentes para ver pagos, reservar y autorizar visitas.' },
      { target: 'save', icon: 'task_alt', title: 'Guarda', text: 'Pulsa crear. Después, desde su ficha, asígnalo a su inmueble como propietario o residente.' },
    ],
  },
  {
    id: 'configurar-cobros', area: 'admin', title: 'Configurar cuotas y tarifas', permission: 'invoices.create',
    steps: [
      {
        route: '/admin/finanzas/conceptos', target: 'create', click: true, icon: 'request_quote',
        title: '1. ¿Qué vas a cobrar?',
        text: 'Un concepto es lo que se cobra: cuota de administración, parqueadero, cuota extraordinaria… Pulsa el botón para crear uno.',
      },
      { target: 'field:code', icon: 'tag', title: 'Código', text: 'Un código corto, por ejemplo ADM.' },
      { target: 'field:name', icon: 'edit', title: 'Nombre', text: 'Por ejemplo "Cuota de administración".' },
      { target: 'save', icon: 'save', title: 'Guarda el concepto', text: 'Pulsa crear y luego Siguiente para definir cuánto paga cada inmueble.' },
      {
        route: '/admin/finanzas/tarifas', target: 'create', click: true, icon: 'payments',
        title: '2. ¿Cuánto paga cada inmueble?',
        text: 'La tarifa dice el valor del concepto: igual para todos, por coeficiente o por m². Pulsa para crearla.',
      },
      { target: 'field:amount', icon: 'attach_money', title: 'Valor', text: 'Escribe el valor mensual por inmueble (o elige otro método de cálculo arriba).' },
      { target: 'save', icon: 'task_alt', title: '¡Listo para facturar!', text: 'Guarda la tarifa. Con esto ya puedes generar la facturación del mes.' },
    ],
  },
  {
    id: 'facturar', area: 'admin', title: 'Generar la facturación del mes', permission: 'invoices.create',
    steps: [
      {
        route: '/admin/finanzas/facturas', icon: 'receipt_long',
        title: 'Facturación del mes en un clic',
        text: 'Habirah crea una factura por cada inmueble según la tarifa. Antes necesitas tener los conceptos y tarifas configurados.',
      },
      { target: 'action:generate-monthly', click: true, icon: 'auto_awesome', title: 'Pulsa "Generar mes"', text: 'Se abre un formulario corto con el periodo a facturar.' },
      { target: 'field:year', icon: 'calendar_month', title: 'Año y mes', text: 'Revisa el año y el mes. Por defecto es el mes actual.' },
      { target: 'field:feeConceptId', icon: 'request_quote', title: 'Concepto', text: 'Elige qué se factura, por ejemplo la cuota de administración.' },
      { target: 'field:issue', icon: 'send', title: '¿Emitir de una vez?', text: 'Si lo dejas sin marcar, las facturas quedan en borrador para que las revises antes de enviarlas. Recomendado la primera vez.' },
      { target: 'action-submit', icon: 'play_arrow', title: 'Genera', text: 'Pulsa "Generar". Verás cuántas facturas se crearon. Luego pulsa Siguiente.' },
      {
        target: 'table', icon: 'fact_check',
        title: 'Revisa y emite',
        text: 'Aquí aparecen las facturas. Las que están en borrador se emiten con el botón "Emitir" de cada fila; ya emitidas, el residente las ve en su portal.',
      },
    ],
  },
  {
    id: 'registrar-pago', area: 'admin', title: 'Registrar un pago', permission: 'payments.create',
    steps: [
      { route: '/admin/finanzas/pagos', target: 'create', click: true, icon: 'payments', title: 'Registrar pago', text: 'Pulsa el botón resaltado cuando un residente te pague o consigne.' },
      { target: 'field:unitId', icon: 'apartment', title: 'Inmueble', text: 'Elige el inmueble que paga.' },
      { target: 'field:amount', icon: 'attach_money', title: 'Valor', text: 'Escribe el valor pagado.' },
      { target: 'field:paymentMethod', icon: 'account_balance', title: 'Medio de pago', text: 'Efectivo, transferencia, consignación… Si tienes el número del comprobante, anótalo en referencia.' },
      { target: 'save', icon: 'task_alt', title: 'Guarda', text: 'Pulsa guardar. El pago se aplica a las facturas más antiguas; si sobra, queda como saldo a favor.' },
    ],
  },
  {
    id: 'enviar-comunicado', area: 'admin', title: 'Enviar un comunicado', permission: 'announcements.create',
    steps: [
      { route: '/admin/comunicados', target: 'create', click: true, icon: 'campaign', title: 'Nuevo comunicado', text: 'Pulsa el botón resaltado para escribir un aviso.' },
      { target: 'field:title', icon: 'title', title: 'Título', text: 'Corto y claro, por ejemplo "Corte de agua el sábado".' },
      { target: 'field:body', icon: 'notes', title: 'Mensaje', text: 'Escribe el detalle. Más abajo eliges a quién va (todo el conjunto, una torre o un grupo) y por qué canales.' },
      { target: 'save', icon: 'send', title: 'Guarda y envía', text: 'Pulsa crear. Desde el comunicado podrás publicarlo y ver quién lo leyó.' },
    ],
  },
  {
    id: 'invitar-equipo', area: 'admin', title: 'Invitar a tu equipo', permission: ['users.invite', 'users.create'],
    steps: [
      { route: '/admin/personas/usuarios', target: 'create', click: true, icon: 'person_add', title: 'Invitar usuario', text: 'Da acceso al contador, al portero o a un miembro del consejo.' },
      { target: 'field:email', icon: 'mail', title: 'Su correo', text: 'Le llegará un enlace para crear su contraseña.' },
      { target: 'field:roleId', icon: 'admin_panel_settings', title: 'Su rol', text: 'El rol define qué puede ver y hacer. Cada uno ve solo lo que le corresponde.' },
      { target: 'save', icon: 'task_alt', title: 'Envía la invitación', text: 'Pulsa crear. Si no le llega, puedes reenviarla desde la lista.' },
    ],
  },
  {
    id: 'atender-pqrs', area: 'admin', title: 'Atender una PQRS', permission: 'pqrs.view',
    steps: [
      { route: '/admin/pqrs', target: 'search', icon: 'search', title: 'Busca la solicitud', text: 'Busca por número, asunto o residente, o filtra por estado.' },
      { target: 'table', icon: 'support_agent', title: 'Ábrela', text: 'Pulsa una solicitud para verla. Desde ahí la asignas a un responsable, respondes al residente y la cierras.' },
    ],
  },

  // ============================== PORTAL DE RESIDENTES ==============================
  {
    id: 'ver-saldo', area: 'portal', title: 'Ver cuánto debo', permission: 'invoices.view',
    steps: [
      { target: 'nav:/portal/pagos', click: true, icon: 'payments', title: 'Entra a Pagos', text: 'Pulsa "Pagos" en el menú.' },
      { route: '/portal/pagos', icon: 'account_balance_wallet', title: 'Tu estado de cuenta', text: 'Aquí ves tu saldo, las facturas pendientes con su fecha de vencimiento y los pagos que ya hiciste.' },
    ],
  },
  {
    id: 'reservar', area: 'portal', title: 'Reservar una zona común', permission: 'reservations.create',
    steps: [
      { route: '/portal/reservas', target: 'create', click: true, icon: 'event', title: 'Nueva reserva', text: 'Pulsa el botón resaltado.' },
      { target: 'field:commonAreaId', icon: 'deck', title: 'Elige la zona', text: 'Salón social, BBQ, piscina… según lo que tenga tu conjunto.' },
      { target: 'field:startsAt', icon: 'schedule', title: 'Día y hora', text: 'Elige cuándo empieza y cuándo termina.' },
      { target: 'save', icon: 'task_alt', title: 'Reserva', text: 'Pulsa crear. Si la zona requiere aprobación, te avisamos cuando la administración la apruebe.' },
    ],
  },
  {
    id: 'autorizar-visita', area: 'portal', title: 'Autorizar una visita', permission: 'visitors.create',
    steps: [
      { route: '/portal/visitantes', target: 'create', click: true, icon: 'person_add', title: 'Nueva visita', text: 'Pulsa el botón resaltado para autorizar a alguien.' },
      { target: 'field:fullName', icon: 'badge', title: '¿Quién viene?', text: 'Escribe el nombre de tu visitante.' },
      { target: 'field:documentNumber', icon: 'id_card', title: 'Documento', text: 'Su número de documento, para que portería lo verifique.' },
      { target: 'save', icon: 'qr_code_2', title: 'Autoriza y comparte el QR', text: 'Pulsa crear y comparte el código QR con tu visita: en portería lo escanean y entra sin llamadas.' },
    ],
  },
  {
    id: 'crear-pqrs', area: 'portal', title: 'Enviar una petición o queja', permission: 'pqrs.create',
    steps: [
      { route: '/portal/pqrs', target: 'create', click: true, icon: 'forum', title: 'Nueva solicitud', text: 'Pulsa el botón resaltado.' },
      { target: 'field:requestType', icon: 'category', title: 'Tipo', text: 'Petición, queja, reclamo, sugerencia, daño…' },
      { target: 'field:subject', icon: 'title', title: 'Asunto', text: 'En pocas palabras, ¿qué pasa?' },
      { target: 'field:description', icon: 'notes', title: 'Cuéntanos', text: 'Describe el caso con detalle: dónde, cuándo y qué necesitas.' },
      { target: 'save', icon: 'send', title: 'Envía', text: 'Pulsa crear. Te avisaremos cuando la administración responda.' },
    ],
  },
];

export const taskTour = (id: string): TaskTour | undefined => TASK_TOURS.find((t) => t.id === id);
