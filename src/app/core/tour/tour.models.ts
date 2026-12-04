import { PermissionRequirement } from '../../shared/models/permission';
import { FeatureKey } from '../../shared/models/plan-feature';

/** Área de la app que tiene su propio recorrido guiado. */
export type TourArea = 'admin' | 'platform' | 'portal' | 'gate';

/**
 * Un paso del recorrido. Se resalta el elemento con `data-tour="<target>"` visible en pantalla; si no hay target
 * o no está visible (ej. menú lateral oculto en el celular), el paso se muestra centrado sin resaltar nada.
 * Los menús ya marcan sus enlaces como `nav:<ruta>` (ej. `nav:/admin/propiedades`).
 */
export interface TourStep {
  target?: string;
  title: string;
  text: string;
  icon?: string;
  /** Solo si el usuario tiene el permiso (con varios basta uno) y el plan incluye la funcionalidad, como en el menú. */
  permission?: PermissionRequirement;
  feature?: FeatureKey;
  /** Antes de mostrar el paso, ir a esta ruta (tutoriales que recorren varias pantallas). */
  route?: string;
  /**
   * El usuario debe hacer clic en el elemento resaltado (se deja pulsar) y el tutorial avanza solo.
   * Úsalo para botones que abren un formulario o cambian de pantalla.
   */
  click?: boolean;
}

/** Tutorial guiado de una tarea concreta ("¿cómo hago la facturación?"), paso a paso por las pantallas reales. */
export interface TaskTour {
  id: string;
  area: TourArea;
  title: string;
  /** Para mostrarlo solo a quien puede hacer la tarea. */
  permission?: PermissionRequirement;
  feature?: FeatureKey;
  steps: TourStep[];
}

export interface TourDef {
  area: TourArea;
  /** Sube la versión cuando el recorrido cambie mucho: se vuelve a mostrar a quienes ya lo vieron. */
  version: number;
  steps: TourStep[];
}
