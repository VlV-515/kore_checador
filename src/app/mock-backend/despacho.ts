import { HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApiFalla } from './api-falla';
import { ContextoPeticion, RespuestaMock } from './contexto';
import { db } from './mock-db';
import { resolverRuta } from './router';

/** Atiende un request del mock: resuelve la ruta, ejecuta el handler y arma la respuesta HTTP. */
export async function despachar(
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
