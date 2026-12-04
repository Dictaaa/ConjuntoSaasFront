import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { TitleStrategy, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { BrandTitleStrategy } from './core/brand-title.strategy';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { errorInterceptor } from './core/http/error.interceptor';
import { authInterceptor } from './core/http/auth.interceptor';
import { complexInterceptor } from './core/http/complex.interceptor';

// Fechas, números y moneda en español de Colombia para los pipes de Angular (date, number, currency…)
registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    { provide: LOCALE_ID, useValue: 'es-CO' },
    // Pestaña del navegador: "<página> · Habirah"
    { provide: TitleStrategy, useClass: BrandTitleStrategy },
    // withComponentInputBinding: params, query params y data de la ruta llegan a los input() (ej. ?plan= en /contacto)
    provideRouter(routes, withComponentInputBinding(), withHashLocation()),
    provideHttpClient(
      withFetch(),
      // Orden: error es el más externo (ve el error final, ya con el refresh intentado);
      // auth agrega el Bearer y refresca ante 401; complex agrega X-Complex-Id.
      withInterceptors([errorInterceptor, authInterceptor, complexInterceptor]),
    ),
  ],
};
