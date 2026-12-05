import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { from, mergeMap, timer } from 'rxjs';
import { API_PREFIJO } from '../core/http/api.config';
import { ApiFalla } from './api-falla';
import { ContextoPeticion, RespuestaMock } from './contexto';
import { db } from './mock-db';
import { resolverRuta } from './router';

/** Latencia simulada de red (ms). */
export const LATENCIA_MIN = 200;
export const LATENCIA_MAX = 600;

/**
 * Backend simulado: atrapa `/api/v1/**`, despacha al handler del recurso y responde
 * con la latencia de una red real. Se elimina completo en la Fase 2.
 */
export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  const url = new URL(req.urlWithParams, 'http://mock.local');
  const esApi = url.pathname === API_PREFIJO || url.pathname.startsWith(`${API_PREFIJO}/`);
  if (!esApi) return next(req);

  const camino = url.pathname.slice(API_PREFIJO.length) || '/';
  const latencia = LATENCIA_MIN + Math.random() * (LATENCIA_MAX - LATENCIA_MIN);

  return timer(latencia).pipe(mergeMap(() => from(despachar(req, camino, url.searchParams))));
};

async function despachar(
  req: HttpRequest<unknown>,
  camino: string,
  query: URLSearchParams,
): Promise<HttpEvent<unknown>> {
  try {
    await db.listo;
    const coincidencia = resolverRuta(req.method, camino);
    if (coincidencia === null) {
      throw new ApiFalla(404, 'NO_ENCONTRADO', `No existe la ruta ${req.method} ${camino}`);
    }
    if (coincidencia === 'metodo-no-permitido') {
      throw new ApiFalla(405, 'METODO_NO_PERMITIDO', `Método ${req.method} no soportado`);
    }
    const ctx: ContextoPeticion = {
      metodo: req.method,
      ruta: camino,
      params: coincidencia.params,
      query,
      // Un JSON real nunca comparte referencias: se clona entrada y salida.
      cuerpo: req.body === null ? null : structuredClone(req.body),
      headers: req.headers,
    };
    const respuesta: RespuestaMock = await coincidencia.ruta.handler(ctx);
    return new HttpResponse({
      status: respuesta.status,
      body: respuesta.cuerpo === undefined ? null : structuredClone(respuesta.cuerpo),
      url: req.urlWithParams,
    });
  } catch (error) {
    const falla =
      error instanceof ApiFalla
        ? error
        : new ApiFalla(500, 'ERROR_INTERNO', 'Ocurrió un error inesperado en el servidor');
    if (!(error instanceof ApiFalla)) console.error('[mock-backend]', error);
    throw new HttpErrorResponse({
      status: falla.status,
      statusText: falla.codigo,
      error: falla.cuerpo,
      url: req.urlWithParams,
    });
  }
}
