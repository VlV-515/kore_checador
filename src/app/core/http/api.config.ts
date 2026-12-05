import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Origen del backend (Fase 1: vacío, mismo origen). */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl,
});

/** Prefijo versionado de la API. */
export const API_PREFIJO = '/api/v1';

/** Construye la URL absoluta de un recurso de la API: `apiUrl('/salud')`. */
export function construirUrlApi(base: string, ruta: string): string {
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${base}${API_PREFIJO}${limpia}`;
}
