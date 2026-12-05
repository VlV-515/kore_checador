import { HttpInterceptorFn } from '@angular/common/http';
import { from, mergeMap, timer } from 'rxjs';
import { API_PREFIJO } from '../core/http/api.config';

/** Latencia simulada de red (ms). */
export const LATENCIA_MIN = 200;
export const LATENCIA_MAX = 600;

/**
 * Backend simulado: atrapa `/api/v1/**`, despacha al handler del recurso y responde
 * con la latencia de una red real. Se elimina completo en la Fase 2.
 * Handlers y semilla se cargan de forma diferida para no pesar en el bundle inicial.
 */
export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  const url = new URL(req.urlWithParams, 'http://mock.local');
  const esApi = url.pathname === API_PREFIJO || url.pathname.startsWith(`${API_PREFIJO}/`);
  if (!esApi) return next(req);

  const camino = url.pathname.slice(API_PREFIJO.length) || '/';
  const latencia = LATENCIA_MIN + Math.random() * (LATENCIA_MAX - LATENCIA_MIN);

  return timer(latencia).pipe(
    mergeMap(() =>
      from(import('./despacho').then((m) => m.despachar(req, camino, url.searchParams))),
    ),
  );
};
