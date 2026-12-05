import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiError } from '../models';
import { ToastService } from '../../shared/k-components/k-toast/toast.service';
import { OMITIR_401_GLOBAL } from './contexto-http';

/** Lee el cuerpo `ApiError` de una respuesta fallida. */
export function apiErrorDe(error: unknown): ApiError | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const cuerpo = error.error as Partial<ApiError> | null;
  return cuerpo && typeof cuerpo.mensaje === 'string'
    ? { codigo: cuerpo.codigo ?? 'ERROR', mensaje: cuerpo.mensaje, detalles: cuerpo.detalles }
    : null;
}

/** `true` si el error es de red o del servidor (falla transitoria, no de negocio). */
export function esFallaTransitoria(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
}

/**
 * Manejo global: 401 → login con "Sesión expirada" (conserva la ruta en `volver`);
 * 403 → toast; 5xx o red → toast genérico. Los 4xx de negocio (409, 422…) los maneja cada pantalla.
 * Las peticiones marcadas con `OMITIR_401_GLOBAL` manejan su propio 401.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && !req.context.get(OMITIR_401_GLOBAL)) {
          // Varios 401 simultáneos: solo el primero (con sesión aún abierta) avisa y redirige.
          if (auth.token()) {
            const volver = router.url;
            auth.cerrarSesionLocal();
            toast.aviso('Vuelve a iniciar sesión.', 'Sesión expirada');
            void router.navigate(['/login'], {
              queryParams: { volver: volver.startsWith('/login') ? null : volver },
            });
          }
        } else if (error.status === 403) {
          toast.error(apiErrorDe(error)?.mensaje ?? 'No tienes permiso para esta acción.');
        } else if (esFallaTransitoria(error)) {
          toast.error('Ocurrió un problema al comunicarse con el servidor. Intenta de nuevo.');
        }
      }
      return throwError(() => error);
    }),
  );
};
