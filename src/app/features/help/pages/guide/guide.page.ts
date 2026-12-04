import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TourService } from '../../../../core/tour/tour.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { GuideShotComponent } from '../../components/guide-shot/guide-shot.component';
import { HelpArea } from '../../help.models';
import { HelpService } from '../../help.service';

/** /admin/ayuda/:id — instructivo ilustrado paso a paso, con "Hazlo conmigo" si hay tutorial interactivo. */
@Component({
  selector: 'app-guide',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent, GuideShotComponent],
  templateUrl: './guide.page.html',
  styleUrl: './guide.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidePage {
  readonly area = input<HelpArea>('admin');
  /** :id de la ruta. */
  readonly id = input<string>('');

  readonly help = inject(HelpService);
  private readonly tour = inject(TourService);

  readonly guide = computed(() => {
    const g = this.help.guide(this.id());
    return g && g.area === this.area() ? g : null;
  });
  readonly hasTask = computed(() => this.help.hasTask(this.id()));
  readonly done = computed(() => this.help.done().has(this.id()));
  readonly next = computed(() => {
    const n = this.guide()?.next;
    return n ? this.help.guide(n) : null;
  });
  readonly base = computed(() => `/${this.area()}/ayuda`);

  doWithMe(): void {
    this.tour.startTask(this.id());
  }

  markDone(): void {
    this.help.toggleDone(this.id(), true);
  }
}
