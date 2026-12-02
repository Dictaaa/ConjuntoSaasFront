import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, CHANGE_PASSWORD_URL } from '../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ComplexContextService } from '../../../../core/context/complex-context.service';

/** Avatar + menú de cuenta. Se usa en los shells de admin, portal y portería. */
@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.scss',
  host: { '(document:click)': 'onDocumentClick($event)', '(document:keydown.escape)': 'open.set(false)' },
})
export class UserMenuComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  readonly session = inject(SessionService);
  readonly ctx = inject(ComplexContextService);
  readonly auth = inject(AuthService);

  readonly changePasswordUrl = CHANGE_PASSWORD_URL;
  readonly open = signal(false);
  readonly canSwitchComplex = computed(() => this.ctx.complexMemberships().length > 1);
  readonly initials = computed(() => {
    const u = this.session.user();
    return u ? `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() || '?' : '?';
  });

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }
}
