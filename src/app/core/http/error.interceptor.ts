import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiError } from '../models';
import { ToastService } from '../../shared/k-components/k-toast/toast.service';

/** Rutas cuyo 401 es parte del flujo (credenciales inválidas) y no una sesión expirada. */
const RUTAS_PUBLICAS = ['/auth/login', '/auth/activar', '/auth/restablecer', '/auth/recuperar'];

/** Lee el cuerpo `ApiError` de una respuesta fallida. */
export function apiErrorDe(error: unknown): ApiError | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const cuerpo = error.error as Partial<ApiError> | null;
  return cuerpo && typeof cuerpo.mensaje === 'string'
    ? { codigo: cuerpo.codigo ?? 'ERROR', mensaje: cuerpo.mensaje, detalles: cuerpo.detalles }
    : null;
}

/**
 * Manejo global: 401 → login con "Sesión expirada"; 403 → toast; 5xx o red → toast genérico.
 * Los 4xx de negocio (409, 422…) los maneja cada pantalla.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const publica = RUTAS_PUBLICAS.some((r) => req.url.includes(r));
        if (error.status === 401 && !publica) {
          auth.cerrarSesionLocal();
          toast.aviso('Vuelve a iniciar sesión.', 'Sesión expirada');
          void router.navigate(['/login'], { queryParams: { motivo: 'expirada' } });
        } else if (error.status === 403) {
          toast.error(apiErrorDe(error)?.mensaje ?? 'No tienes permiso para esta acción.');
        } else if (error.status === 0 || error.status >= 500) {
          toast.error('Ocurrió un problema al comunicarse con el servidor. Intenta de nuevo.');
        }
      }
      return throwError(() => error);
    }),
  );
};
