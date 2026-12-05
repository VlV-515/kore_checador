import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_URL, construirUrlApi } from '../http/api.config';
import { AuthService } from './auth.service';

/** Agrega `Authorization: Bearer <token>` solo a las llamadas a la API propia. */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  const prefijo = construirUrlApi(inject(API_URL), '/');
  if (!token || !req.url.startsWith(prefijo)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
