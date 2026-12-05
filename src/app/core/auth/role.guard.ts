import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../models';
import { ToastService } from '../../shared/k-components/k-toast/toast.service';
import { AuthService } from './auth.service';

/** Exige un rol; si no lo tiene, avisa y manda al inicio de su rol. */
export function roleGuard(rol: Rol): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    if (auth.persona()?.rol === rol) return true;
    inject(ToastService).aviso('No tienes permiso para entrar a esa sección.');
    return inject(Router).parseUrl(auth.autenticado() ? auth.rutaInicio() : '/login');
  };
}
