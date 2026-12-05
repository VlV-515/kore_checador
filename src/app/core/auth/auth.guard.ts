import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { ToastService } from '../../shared/k-components/k-toast/toast.service';
import { AuthService } from './auth.service';

/** Exige sesión; sin ella manda al login conservando la ruta pedida. */
export const authGuard: CanActivateFn & CanActivateChildFn = (_ruta, estado) => {
  const auth = inject(AuthService);
  if (auth.autenticado()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { volver: estado.url } });
};

/** Para pantallas públicas de acceso: con sesión manda al inicio del rol. */
export const sinSesionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).parseUrl(auth.rutaInicio()) : true;
};

/**
 * Para enlaces de un solo uso (activar, restablecer): si hay una sesión abierta la cierra
 * en local y avisa, para no mezclar la sesión actual con la cuenta del enlace.
 */
export const cerrarSesionAbiertaGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.autenticado()) {
    auth.cerrarSesionLocal();
    inject(ToastService).info('Cerramos tu sesión para continuar con el enlace.');
  }
  return true;
};
