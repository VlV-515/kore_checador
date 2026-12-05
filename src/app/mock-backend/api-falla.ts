import { ApiError } from '../core/models';

/** Error de negocio que el interceptor convierte en `HttpErrorResponse` con su status. */
export class ApiFalla extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 405 | 409 | 422 | 500,
    readonly codigo: string,
    mensaje: string,
    readonly detalles?: Record<string, string>,
  ) {
    super(mensaje);
  }

  get cuerpo(): ApiError {
    return {
      codigo: this.codigo,
      mensaje: this.message,
      ...(this.detalles ? { detalles: this.detalles } : {}),
    };
  }
}
