import { Guide, HelpArea } from './help.models';

/**
 * Instructivo ilustrado del Centro de ayuda. Solo datos: cada guía es una lista de pasos con su mini pantalla.
 * Si existe un tutorial con el mismo id en core/tour/tasks.ts, la guía muestra el botón "Hazlo conmigo".
 */

const ADMIN_MENU = ['Inicio', 'Propiedades', 'Personas', 'Facturas', 'Pagos', 'Comunicados', 'PQRS'];
const PORTAL_MENU = ['Inicio', 'Pagos', 'Reservas', 'Visitantes', 'PQRS'];

export const GUIDES: Guide[] = [
  // ============================== ADMINISTRACIÓN · EMPIEZA AQUÍ ==============================
  {
    id: 'primeros-pasos', area: 'admin', category: 'Empieza aquí', icon: 'rocket_launch', minutes: 2,
    title: 'Tus primeros pasos en Habirah',
    summary: 'El orden recomendado para dejar tu conjunto funcionando en una tarde.',
    next: 'crear-inmuebles',
    steps: [
      {
        title: 'Así está organizada la aplicación',
        text: 'A la izquierda tienes el menú con cada módulo. Arriba ves el conjunto en el que trabajas, tus notificaciones y el botón (?) para repetir la guía.',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Inicio', focus: 'menu', note: 'Todo está en el menú' },
      },
      {
        title: '1. Crea las torres y los inmuebles',
        text: 'Todo parte de aquí: las facturas, las visitas y las reservas se asocian a un inmueble.',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Propiedades', focus: 'menu', note: 'Empieza por aquí' },
      },
      {
        title: '2. Registra a propietarios y residentes',
        text: 'Asígnalos a su inmueble. Con su correo podrán entrar al portal desde el celular.',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Personas', focus: 'menu' },
      },
      {
        title: '3. Configura las cuotas y genera la facturación',
        text: 'Define qué se cobra y cuánto paga cada inmueble; luego la facturación del mes sale en un clic.',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Facturas', focus: 'menu' },
      },
      {
        title: '4. Invita a tu equipo',
        text: 'Contador, portero, consejo: cada uno entra con su usuario y ve solo lo que le corresponde.',
        shot: { screen: 'done', title: '¡Tu conjunto está listo!', note: 'Puedes hacer cada paso con el botón "Hazlo conmigo"' },
        tip: 'Si tienes dudas en cualquier momento, abre el asistente (el botón redondo de abajo a la derecha) y pregúntale.',
      },
    ],
  },
  {
    id: 'crear-inmuebles', area: 'admin', category: 'Empieza aquí', icon: 'apartment', minutes: 3, permission: 'units.view',
    title: 'Crear torres e inmuebles',
    summary: 'Registra las torres o bloques y luego cada apartamento, casa, local o parqueadero.',
    next: 'registrar-personas',
    steps: [
      {
        title: 'Entra a Propiedades → Torres',
        text: 'Abre "Propiedades" en el menú y elige la pestaña "Torres y bloques".',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Propiedades', focus: 'menu' },
      },
      {
        title: 'Crea una torre',
        text: 'Pulsa "Nueva torre o bloque".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Propiedades', title: 'Torres y bloques', button: 'Nueva torre', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Ponle código y nombre',
        text: 'Un código corto (T1) y el nombre que verán todos (Torre 1). Guarda y repite con cada torre.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Propiedades', title: 'Nueva torre', fields: ['Código', 'Nombre', 'Pisos'], field: 0, save: 'Crear torre', focus: 'field', note: 'Ej. T1' },
        tip: '¿Conjunto de casas? Puedes crear una sola "etapa" o ir directo a los inmuebles.',
      },
      {
        title: 'Ahora, los inmuebles',
        text: 'En "Propiedades" pulsa "Nuevo inmueble": elige la torre, escribe el número (502), el tipo y su coeficiente.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Propiedades', title: 'Nuevo inmueble', fields: ['Torre', 'Número', 'Tipo', 'Coeficiente'], field: 1, save: 'Crear inmueble', focus: 'field', note: 'Ej. 502' },
      },
      {
        title: '¡Listo!',
        text: 'Tus inmuebles aparecen en la lista. El siguiente paso es registrar a las personas que viven en ellos.',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Propiedades', title: 'Inmuebles', button: 'Nuevo inmueble', focus: 'table' },
      },
    ],
  },
  {
    id: 'registrar-personas', area: 'admin', category: 'Empieza aquí', icon: 'group', minutes: 2, permission: 'persons.view',
    title: 'Registrar propietarios y residentes',
    summary: 'Crea a cada persona y asígnala a su inmueble para que pueda usar el portal.',
    next: 'configurar-cobros',
    steps: [
      {
        title: 'Entra a Personas',
        text: 'En el menú, abre "Personas" y pulsa "Nueva persona".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Personas', title: 'Personas', button: 'Nueva persona', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Llena sus datos',
        text: 'Nombre, documento, teléfono y correo. El correo es importante: con él entrará al portal.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Personas', title: 'Nueva persona', fields: ['Nombres', 'Documento', 'Teléfono', 'Correo'], field: 3, save: 'Crear persona', focus: 'field', note: 'Para entrar al portal' },
      },
      {
        title: 'Asígnalo a su inmueble',
        text: 'Desde su ficha (o la del inmueble) indícalo como propietario o residente.',
        shot: { screen: 'done', title: 'Persona registrada', note: 'Ahora ya puede ver sus pagos y reservar desde el celular' },
      },
    ],
  },
  {
    id: 'invitar-equipo', area: 'admin', category: 'Empieza aquí', icon: 'manage_accounts', minutes: 1, permission: 'users.view',
    title: 'Invitar a tu equipo',
    summary: 'Da acceso al contador, al portero o al consejo, cada uno con su rol.',
    steps: [
      {
        title: 'Entra a Usuarios',
        text: 'En el menú, sección Configuración, abre "Usuarios" y pulsa "Invitar usuario".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Personas', title: 'Usuarios', button: 'Invitar usuario', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Correo y rol',
        text: 'Escribe su correo y elige su rol: el rol define qué puede ver y hacer.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Personas', title: 'Invitar usuario', fields: ['Correo', 'Nombre', 'Rol'], field: 2, save: 'Invitar', focus: 'field', note: 'Ej. Contador' },
        tip: 'En "Roles y permisos" puedes crear roles a tu medida.',
      },
      {
        title: 'Le llega un correo',
        text: 'Con el enlace crea su contraseña y entra. Si no le llega, reenvía la invitación desde la lista.',
        shot: { screen: 'done', title: 'Invitación enviada' },
      },
    ],
  },

  // ============================== ADMINISTRACIÓN · FINANZAS ==============================
  {
    id: 'configurar-cobros', area: 'admin', category: 'Finanzas', icon: 'request_quote', minutes: 3, permission: 'invoices.view',
    title: 'Configurar cuotas y tarifas',
    summary: 'Define qué se cobra (conceptos) y cuánto paga cada inmueble (tarifas).',
    next: 'facturar',
    steps: [
      {
        title: 'Crea un concepto de cobro',
        text: 'En Finanzas → "Conceptos y tarifas", pulsa "Nuevo concepto". Un concepto es lo que se cobra: administración, parqueadero, extraordinaria…',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Facturas', title: 'Nuevo concepto', fields: ['Código', 'Nombre', 'Tipo'], field: 1, save: 'Crear concepto', focus: 'field', note: 'Ej. Administración' },
      },
      {
        title: 'Crea la tarifa',
        text: 'En la pestaña "Tarifas" pulsa "Nueva tarifa": elige el concepto y cómo se calcula (valor fijo, por coeficiente o por m²).',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Facturas', title: 'Nueva tarifa', fields: ['Concepto', 'Método de cálculo', 'Valor por inmueble', 'Vigente desde'], field: 2, save: 'Crear tarifa', focus: 'field', note: 'Ej. $250.000' },
        tip: 'Con "Vista previa" ves cuánto le tocaría a cada inmueble antes de facturar.',
      },
      {
        title: '¡Listo para facturar!',
        text: 'Con el concepto y su tarifa ya puedes generar la facturación del mes.',
        shot: { screen: 'done', title: 'Cobros configurados' },
      },
    ],
  },
  {
    id: 'facturar', area: 'admin', category: 'Finanzas', icon: 'receipt_long', minutes: 2, permission: 'invoices.view',
    title: 'Generar la facturación del mes',
    summary: 'Crea en un clic una factura para cada inmueble según su tarifa.',
    next: 'registrar-pago',
    steps: [
      {
        title: 'Entra a Facturas',
        text: 'En el menú, sección Finanzas, abre "Facturas".',
        shot: { screen: 'menu', menu: ADMIN_MENU, active: 'Facturas', focus: 'menu' },
      },
      {
        title: 'Pulsa "Generar mes"',
        text: 'Arriba a la derecha está el botón "Generar mes".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Facturas', title: 'Facturas', button: 'Generar mes', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Elige el periodo y el concepto',
        text: 'Revisa año y mes, y elige el concepto (por ejemplo, la cuota de administración).',
        shot: { screen: 'modal', menu: ADMIN_MENU, active: 'Facturas', title: 'Generar facturas del mes', fields: ['Año', 'Mes', 'Concepto', 'Vencimiento'], field: 2, save: 'Generar', focus: 'field', note: 'Ej. Administración' },
        tip: 'La primera vez deja sin marcar "Emitir de una vez": quedan en borrador para que las revises.',
      },
      {
        title: 'Genera',
        text: 'Pulsa "Generar". Verás cuántas facturas se crearon y cuántos inmuebles se omitieron (los que ya tenían factura del mes).',
        shot: { screen: 'modal', menu: ADMIN_MENU, active: 'Facturas', title: 'Generar facturas del mes', fields: ['Año', 'Mes', 'Concepto', 'Vencimiento'], save: 'Generar', focus: 'save', note: 'Pulsa aquí' },
      },
      {
        title: 'Revisa y emite',
        text: 'Las facturas en borrador se emiten con el botón "Emitir" de cada fila. Ya emitidas, cada residente las ve en su portal.',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Facturas', title: 'Facturas', button: 'Generar mes', focus: 'row', note: 'Emitir' },
      },
    ],
  },
  {
    id: 'registrar-pago', area: 'admin', category: 'Finanzas', icon: 'payments', minutes: 1, permission: 'payments.view',
    title: 'Registrar un pago',
    summary: 'Anota los pagos de los residentes; se aplican solos a sus facturas.',
    steps: [
      {
        title: 'Entra a Pagos',
        text: 'En Finanzas abre "Pagos" y pulsa "Registrar pago".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Pagos', title: 'Pagos', button: 'Registrar pago', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Datos del pago',
        text: 'Elige el inmueble, escribe el valor, la fecha y el medio de pago. Si tienes número de comprobante, anótalo.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Pagos', title: 'Registrar pago', fields: ['Inmueble', 'Valor', 'Fecha', 'Medio de pago'], field: 1, save: 'Guardar pago', focus: 'field', note: 'Ej. $250.000' },
      },
      {
        title: 'Se aplica solo',
        text: 'El pago se aplica a las facturas más antiguas del inmueble. Si sobra, queda como saldo a favor.',
        shot: { screen: 'done', title: 'Pago registrado' },
        tip: 'En "Cartera" ves quién está en mora y desde cuándo.',
      },
    ],
  },

  // ============================== ADMINISTRACIÓN · COMUNICACIÓN ==============================
  {
    id: 'enviar-comunicado', area: 'admin', category: 'Comunicación', icon: 'campaign', minutes: 1, permission: 'announcements.view',
    title: 'Enviar un comunicado',
    summary: 'Avisa a todo el conjunto, a una torre o a un grupo.',
    steps: [
      {
        title: 'Nuevo comunicado',
        text: 'Abre "Comunicados" y pulsa "Nuevo comunicado".',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'Comunicados', title: 'Comunicados', button: 'Nuevo comunicado', focus: 'button', note: 'Pulsa aquí' },
      },
      {
        title: 'Escribe el aviso',
        text: 'Título corto, el mensaje y a quién va dirigido. Elige los canales: app y correo.',
        shot: { screen: 'form', menu: ADMIN_MENU, active: 'Comunicados', title: 'Nuevo comunicado', fields: ['Título', 'Mensaje', 'Dirigido a', 'Canales'], field: 0, save: 'Crear comunicado', focus: 'field', note: 'Ej. Corte de agua' },
      },
      {
        title: 'Publica y mide',
        text: 'Al publicarlo llega a los residentes y puedes ver quién lo leyó.',
        shot: { screen: 'done', title: 'Comunicado enviado' },
      },
    ],
  },
  {
    id: 'atender-pqrs', area: 'admin', category: 'Comunicación', icon: 'support_agent', minutes: 1, permission: 'pqrs.view',
    title: 'Atender una PQRS',
    summary: 'Responde peticiones, quejas y reclamos a tiempo.',
    steps: [
      {
        title: 'Abre la solicitud',
        text: 'En "PQRS" busca o filtra por estado y pulsa la solicitud.',
        shot: { screen: 'list', menu: ADMIN_MENU, active: 'PQRS', title: 'PQRS', focus: 'row', note: 'Ábrela' },
      },
      {
        title: 'Asigna, responde y cierra',
        text: 'Asígnala a un responsable, responde al residente (le llega notificación) y ciérrala cuando esté resuelta.',
        shot: { screen: 'done', title: 'PQRS atendida' },
        tip: 'Una PQRS de daño puede abrir una orden de mantenimiento.',
      },
    ],
  },

  // ============================== PORTAL DE RESIDENTES ==============================
  {
    id: 'bienvenida-portal', area: 'portal', category: 'Empieza aquí', icon: 'waving_hand', minutes: 1,
    title: 'Conoce tu portal',
    summary: 'Todo lo de tu vivienda en el celular, sin llamar a la administración.',
    next: 'ver-saldo',
    steps: [
      {
        title: 'El menú de abajo',
        text: 'Desde el celular, la barra de abajo te lleva a Pagos, Reservas, Visitantes y PQRS.',
        shot: { screen: 'menu', device: 'phone', menu: PORTAL_MENU, active: 'Pagos', focus: 'menu', note: 'Toca para entrar' },
      },
      {
        title: 'Notificaciones',
        text: 'Te avisamos cuando llega tu visita, un paquete o una respuesta de la administración.',
        shot: { screen: 'done', device: 'phone', title: 'Siempre al tanto' },
        tip: '¿Dudas? Toca el botón redondo del asistente y pregúntale.',
      },
    ],
  },
  {
    id: 'ver-saldo', area: 'portal', category: 'Pagos', icon: 'payments', minutes: 1, permission: 'invoices.view',
    title: 'Ver cuánto debo',
    summary: 'Tu estado de cuenta: saldo, facturas y pagos.',
    steps: [
      {
        title: 'Entra a Pagos',
        text: 'Toca "Pagos" en el menú.',
        shot: { screen: 'menu', device: 'phone', menu: PORTAL_MENU, active: 'Pagos', focus: 'menu', note: 'Toca aquí' },
      },
      {
        title: 'Tu estado de cuenta',
        text: 'Arriba ves tu saldo; abajo, las facturas pendientes con su vencimiento y los pagos que ya hiciste.',
        shot: { screen: 'list', device: 'phone', menu: PORTAL_MENU, active: 'Pagos', title: 'Mis pagos', focus: 'table' },
      },
    ],
  },
  {
    id: 'reservar', area: 'portal', category: 'Zonas comunes', icon: 'event', minutes: 1, permission: 'reservations.view',
    title: 'Reservar una zona común',
    summary: 'Salón social, BBQ, piscina… en segundos.',
    steps: [
      {
        title: 'Nueva reserva',
        text: 'En "Reservas" toca "Nueva reserva".',
        shot: { screen: 'list', device: 'phone', menu: PORTAL_MENU, active: 'Reservas', title: 'Mis reservas', button: 'Nueva reserva', focus: 'button', note: 'Toca aquí' },
      },
      {
        title: 'Zona, día y hora',
        text: 'Elige la zona y el horario. Si está ocupado, te lo decimos.',
        shot: { screen: 'form', device: 'phone', menu: PORTAL_MENU, active: 'Reservas', title: 'Nueva reserva', fields: ['Zona común', 'Inicio', 'Fin', 'Asistentes'], field: 0, save: 'Reservar', focus: 'field', note: 'Ej. Salón social' },
      },
      {
        title: '¡Reservado!',
        text: 'Si la zona requiere aprobación, te avisamos cuando la administración la apruebe.',
        shot: { screen: 'done', device: 'phone', title: 'Reserva creada' },
      },
    ],
  },
  {
    id: 'autorizar-visita', area: 'portal', category: 'Visitas', icon: 'qr_code_2', minutes: 1, permission: 'visitors.view',
    title: 'Autorizar una visita',
    summary: 'Tu visitante entra con un código QR, sin llamadas a portería.',
    steps: [
      {
        title: 'Nueva visita',
        text: 'En "Visitantes" toca "Nueva visita".',
        shot: { screen: 'list', device: 'phone', menu: PORTAL_MENU, active: 'Visitantes', title: 'Mis visitas', button: 'Nueva visita', focus: 'button', note: 'Toca aquí' },
      },
      {
        title: '¿Quién viene?',
        text: 'Escribe su nombre, documento y, si quieres, la hora de llegada y la placa del vehículo.',
        shot: { screen: 'form', device: 'phone', menu: PORTAL_MENU, active: 'Visitantes', title: 'Nueva visita', fields: ['Nombre', 'Documento', 'Llegada', 'Placa'], field: 0, save: 'Autorizar', focus: 'field', note: 'Nombre del visitante' },
      },
      {
        title: 'Comparte el QR',
        text: 'Al guardar ves el código QR de la visita. Toca "Compartir" para enviarle la imagen por WhatsApp: en portería lo escanean con la cámara y entra.',
        shot: { screen: 'done', device: 'phone', title: 'Visita autorizada', note: 'Comparte el código QR' },
      },
    ],
  },
  {
    id: 'crear-pqrs', area: 'portal', category: 'PQRS', icon: 'forum', minutes: 1, permission: 'pqrs.view',
    title: 'Enviar una petición o queja',
    summary: 'Escribe a la administración y sigue la respuesta.',
    steps: [
      {
        title: 'Nueva solicitud',
        text: 'En "PQRS" toca "Nueva solicitud".',
        shot: { screen: 'list', device: 'phone', menu: PORTAL_MENU, active: 'PQRS', title: 'Mis PQRS', button: 'Nueva solicitud', focus: 'button', note: 'Toca aquí' },
      },
      {
        title: 'Cuéntanos qué pasa',
        text: 'Elige el tipo (petición, queja, reclamo…), escribe un asunto y descríbelo con detalle.',
        shot: { screen: 'form', device: 'phone', menu: PORTAL_MENU, active: 'PQRS', title: 'Nueva solicitud', fields: ['Tipo', 'Asunto', 'Descripción'], field: 2, save: 'Enviar', focus: 'field', note: 'Con detalle' },
      },
      {
        title: 'Sigue la respuesta',
        text: 'Te avisamos cuando la administración responda.',
        shot: { screen: 'done', device: 'phone', title: 'Solicitud enviada' },
      },
    ],
  },
];

/** Orden recomendado para arrancar (tarjeta "Empieza aquí"). */
export const START_HERE: Record<HelpArea, string[]> = {
  admin: ['primeros-pasos', 'crear-inmuebles', 'registrar-personas', 'configurar-cobros', 'facturar', 'invitar-equipo'],
  portal: ['bienvenida-portal', 'ver-saldo', 'autorizar-visita', 'reservar'],
};

export const guideById = (id: string): Guide | undefined => GUIDES.find((g) => g.id === id);
export const guidesFor = (area: HelpArea): Guide[] => GUIDES.filter((g) => g.area === area);
