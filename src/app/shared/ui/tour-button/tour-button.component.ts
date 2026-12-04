import { Component, inject, input } from '@angular/core';
import { TourArea } from '../../../core/tour/tour.models';
import { TourService } from '../../../core/tour/tour.service';

/** Botón de ayuda (?) de las barras superiores: repite el recorrido guiado del área. */
@Component({
  selector: 'app-tour-button',
  standalone: true,
  template: `
    <button type="button" class="help" data-tour="help" (click)="tour.start(area())" aria-label="Ver la guía de uso" title="Ver la guía de uso">
      <span class="material-symbols-outlined">help</span>
    </button>
  `,
  styles: `
    :host { display: inline-flex; }
    .help {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: inherit;
      cursor: pointer;
      transition: background 150ms ease;
    }
    .help:hover { background: var(--c-sand); }
  `,
})
export class TourButtonComponent {
  readonly tour = inject(TourService);
  readonly area = input.required<TourArea>();
}
