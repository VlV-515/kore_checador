import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_PREFIJO } from '../http/api.config';
import { AuthService } from './auth.service';

/** Agrega `Authorization: Bearer <token>` a las llamadas a la API. */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (!token || !req.url.includes(`${API_PREFIJO}/`)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
