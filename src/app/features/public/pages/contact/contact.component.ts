
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { BRAND, whatsappLink } from '../../../../core/brand';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly http = inject(HttpClient);

  readonly plan = input<string>();

  readonly sizes = [
    'Menos de 50 viviendas',
    '50 a 150 viviendas',
    '150 a 400 viviendas',
    'Más de 400 viviendas',
    'Administro varios conjuntos',
  ];

  readonly brand = BRAND;
  readonly whatsapp = whatsappLink('Hola, quiero una demo de Habirah');

  readonly loading = signal(false);
  readonly sent = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    company: ['', Validators.required],
    size: ['', Validators.required],
    message: [''],
    consent: [false, Validators.requiredTrue],
  });

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const body = {
      ...this.form.getRawValue(),
      plan: this.plan() ?? null,
    };

    const request$: Observable<unknown> = this.http.post(`${environment.apiUrl}/public/leads`, body);

    request$.subscribe({
      next: () => {
        this.loading.set(false);
        this.sent.set(true);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(
          'No pudimos enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.',
        );
      },
    });
  }
}
