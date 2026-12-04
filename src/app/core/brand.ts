/** Marca y datos de contacto de la plataforma: cámbialos solo aquí. */
export const BRAND = {
  name: 'Habirah',
  /** Letra del logo */
  initial: 'H',
  /** WhatsApp en formato internacional sin "+" ni espacios (para wa.me) */
  whatsapp: '573171662271',
  /** WhatsApp como se muestra */
  whatsappLabel: '+57 317 166 2271',
} as const;

/** Enlace de WhatsApp con un mensaje inicial opcional. */
export const whatsappLink = (text?: string): string =>
  `https://wa.me/${BRAND.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
