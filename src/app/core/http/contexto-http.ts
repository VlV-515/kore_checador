import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Marca una petición cuyo 401 es parte del flujo (credenciales inválidas, token de enlace, logout)
 * y no una sesión expirada: el interceptor de errores no cierra la sesión ni redirige.
 */
export const OMITIR_401_GLOBAL = new HttpContextToken<boolean>(() => false);

export const sinManejo401 = () => new HttpContext().set(OMITIR_401_GLOBAL, true);
