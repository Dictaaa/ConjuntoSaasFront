import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

/**
 * La app usa rutas con "#" (hosting estático). Los enlaces sin "#" (correos antiguos, enlaces escritos a mano como
 * habirah.com/reset-password?token=...) llegan por el 404.html: se pasan a su ruta con "#" antes de arrancar.
 */
function redirectToHashRoute(): boolean {
  const { pathname, search, hash } = window.location;
  const base = new URL(document.baseURI).pathname; // "/" o "/ConjuntoSaasFront/"
  if (hash || !pathname.startsWith(base)) return false;
  const route = pathname.slice(base.length).replace(/^\/+|\/+$/g, '');
  if (!route || route === 'index.html') return false;
  window.location.replace(`${base}#/${route}${search}`);
  return true;
}

if (!redirectToHashRoute()) {
  bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
}
