import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { isApiError } from '../../../../shared/models/api-error';
import { PASSWORD_HINT, passwordsMatch, strongPassword } from '../../password.validators';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent {
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly session = inject(SessionService);

  /** Si viene forzado por el backend (must_change_password) no se puede omitir. */
  readonly forced = !!this.session.user()?.mustChangePassword;
  readonly hint = PASSWORD_HINT;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, strongPassword]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const { currentPassword, newPassword } = this.form.getRawValue();
    if (currentPassword === newPassword) {
      this.error.set('La nueva contraseña debe ser distinta de la actual.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.toast.success('Contraseña actualizada. Cerramos tus otras sesiones abiertas.');
        this.router.navigateByUrl(this.auth.landingRoute());
      },
      error: (e: unknown) => {
        this.loading.set(false);
        if (isApiError(e) && e.code === 'INVALID_CREDENTIALS') {
          this.form.controls.currentPassword.reset('');
          this.error.set('La contraseña actual no es correcta.');
          return;
        }
        this.error.set(isApiError(e) && e.status > 0 && e.status < 500 ? e.message : null);
      },
    });
  }

  cancel(): void {
    this.router.navigateByUrl(this.auth.landingRoute());
  }
}
