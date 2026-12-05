import { HttpRequest } from '@angular/common/http';

/** Datos del request que recibe cada handler (equivalente al `*http.Request` de Go). */
export interface ContextoPeticion {
  metodo: string;
  ruta: string;
  params: Record<string, string>;
  query: URLSearchParams;
  cuerpo: unknown;
  headers: HttpRequest<unknown>['headers'];
}

/** Respuesta de un handler: status y cuerpo JSON. */
export interface RespuestaMock {
  status: 200 | 201 | 204;
  cuerpo?: unknown;
}

export type Handler = (ctx: ContextoPeticion) => RespuestaMock | Promise<RespuestaMock>;

export function ok(cuerpo: unknown): RespuestaMock {
  return { status: 200, cuerpo };
}

export function creado(cuerpo: unknown): RespuestaMock {
  return { status: 201, cuerpo };
}

export function sinContenido(): RespuestaMock {
  return { status: 204 };
}
