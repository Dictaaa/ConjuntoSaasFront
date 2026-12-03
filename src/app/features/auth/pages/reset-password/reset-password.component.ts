import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/notifications/toast.service';
import { isApiError } from '../../../../shared/models/api-error';
import { PASSWORD_HINT, passwordsMatch, strongPassword } from '../../password.validators';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  readonly token = this.query.get('token');
  /** El mismo enlace sirve para aceptar una invitación: el usuario crea su primera contraseña y su cuenta queda activa. */
  readonly invite = this.query.get('invite') === '1';
  readonly hint = PASSWORD_HINT;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      newPassword: ['', [Validators.required, strongPassword]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid || !this.token) return this.form.markAllAsTouched();
    this.loading.set(true);
    this.error.set(null);

    this.auth.resetPassword(this.token, this.form.controls.newPassword.value).subscribe({
      next: () => {
        this.toast.success(this.invite ? 'Tu cuenta quedó activa. Ya puedes iniciar sesión.' : 'Contraseña actualizada. Ya puedes iniciar sesión.');
        this.router.navigate(['/login']);
      },
      error: (e: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(e) && e.status > 0 && e.status < 500 ? e.message : null);
      },
    });
  }
}