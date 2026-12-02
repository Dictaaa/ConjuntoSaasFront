import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { errorInterceptor } from './core/http/error.interceptor';
import { authInterceptor } from './core/http/auth.interceptor';
import { complexInterceptor } from './core/http/complex.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // withComponentInputBinding: los query/path params llegan a los input() (ej. ?plan= en /contacto)
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withFetch(),
      // Orden: error es el más externo (ve el error final, ya con el refresh intentado);
      // auth agrega el Bearer y refresca ante 401; complex agrega X-Complex-Id.
      withInterceptors([errorInterceptor, authInterceptor, complexInterceptor]),
    ),
  ],
};
