import { PermissionRequirement } from '../../shared/models/permission';
import { FeatureKey } from '../../shared/models/plan-feature';

export type HelpArea = 'admin' | 'portal';

/**
 * Ilustración de un paso: una mini pantalla dibujada (sin capturas que se desactualicen) con el elemento a usar
 * resaltado y un cursor apuntándolo.
 */
export interface Shot {
  /** Qué pantalla se dibuja. */
  screen: 'menu' | 'list' | 'form' | 'modal' | 'done';
  /** Escritorio (administración, con menú lateral) o celular (portal, con barra inferior). */
  device?: 'desktop' | 'phone';
  /** Título de la página dibujada. */
  title?: string;
  /** Ítems del menú; `active` es el resaltado. */
  menu?: string[];
  active?: string;
  /** Botón principal de la cabecera (ej. "Nueva factura"). */
  button?: string;
  /** Campos del formulario; `field` es el índice del resaltado. */
  fields?: string[];
  field?: number;
  /** Botón de guardar del formulario. */
  save?: string;
  /** Qué se resalta. */
  focus?: 'menu' | 'button' | 'field' | 'save' | 'row' | 'table';
  /** Texto del globo explicativo junto al elemento resaltado. */
  note?: string;
}

export interface GuideStep {
  title: string;
  text: string;
  shot: Shot;
  /** Consejo opcional ("💡 ...") debajo del texto. */
  tip?: string;
}

export interface Guide {
  /** Mismo id que el tutorial "Hazlo conmigo" (core/tour/tasks.ts) cuando existe. */
  id: string;
  area: HelpArea;
  category: string;
  icon: string;
  title: string;
  summary: string;
  minutes: number;
  permission?: PermissionRequirement;
  feature?: FeatureKey;
  steps: GuideStep[];
  /** Guía recomendada a continuación. */
  next?: string;
}
