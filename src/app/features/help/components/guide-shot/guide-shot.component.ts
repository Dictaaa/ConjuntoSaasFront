import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BRAND } from '../../../../core/brand';
import { Shot } from '../../help.models';

/**
 * Dibuja la ilustración de un paso: una mini pantalla (escritorio o celular) con el elemento a usar resaltado,
 * un globo con la explicación y un cursor que lo señala. Se dibuja con HTML/CSS, así nunca queda desactualizada.
 */
@Component({
  selector: 'app-guide-shot',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './guide-shot.component.html',
  styleUrl: './guide-shot.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideShotComponent {
  readonly shot = input.required<Shot>();

  readonly s = computed(() => this.shot());
  readonly brand = BRAND;
  readonly phone = computed(() => this.shot().device === 'phone');
  readonly menu = computed(() => this.shot().menu ?? []);
  /** En el celular la barra inferior tiene sitio para 5 ítems. */
  readonly phoneMenu = computed(() => this.menu().slice(0, 5));
  readonly fields = computed(() => this.shot().fields ?? []);
  readonly rows = [0, 1, 2, 3];

  readonly icons: Record<string, string> = {
    Inicio: 'home', Propiedades: 'apartment', Personas: 'group', Facturas: 'receipt_long', Pagos: 'payments',
    Comunicados: 'campaign', PQRS: 'forum', Reservas: 'event', Visitantes: 'person_add',
  };

  is(focus: Shot['focus']): boolean {
    return this.shot().focus === focus;
  }

  isActive(item: string): boolean {
    return this.shot().active === item;
  }

  isField(i: number): boolean {
    return this.is('field') && this.shot().field === i;
  }
}
