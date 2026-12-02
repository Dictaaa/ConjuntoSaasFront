import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ApiError, isApiError } from '../../../../shared/models/api-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly mfaStep = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    mfaCode: [''],
  });

  touched(c: 'email' | 'password'): boolean {
    return this.form.controls[c].touched;
  }

  submit(): void {
    const { email, password, mfaCode } = this.form.getRawValue();
    if (this.mfaStep() ? mfaCode.trim().length < 6 : this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.auth.login({ email: email.trim(), password, ...(this.mfaStep() ? { mfaCode: mfaCode.trim() } : {}) }).subscribe({
      next: () => {
        this.loading.set(false);
        // Si debe cambiar la contraseña, landingRoute() lo lleva allá (y los guards no lo dejan pasar a otra parte)
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : this.auth.landingRoute());
      },
      error: (e: unknown) => {
        this.loading.set(false);
        const err: ApiError | null = isApiError(e) ? e : null;
        if (err?.code === 'MFA_REQUIRED') {
          this.mfaStep.set(true);
          return;
        }
        if (err?.code === 'INVALID_MFA_CODE') this.form.controls.mfaCode.reset('');
        // Los errores de red y 5xx ya los muestra el toast
        this.error.set(err && err.status !== 0 && err.status < 500 ? err.message : null);
      },
    });
  }

  backToCredentials(): void {
    this.mfaStep.set(false);
    this.error.set(null);
    this.form.controls.mfaCode.reset('');
  }
}