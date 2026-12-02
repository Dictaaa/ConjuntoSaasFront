import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ComplexContextService } from '../context/complex-context.service';

/** Agrega X-Complex-Id a todo lo que no sea /auth (el backend lo exige en las rutas "scoped"). */
export const complexInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  const path = req.url.slice(environment.apiUrl.length);
  if (path.startsWith('/auth')) return next(req);

  const id = inject(ComplexContextService).complexId();
  return next(id ? req.clone({ setHeaders: { 'X-Complex-Id': id } }) : req);
};