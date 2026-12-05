/** Respuesta paginada estándar de la API. */
export interface Lista<T> {
  items: T[];
  total: number;
  pagina: number;
  tamanoPagina: number;
}

/** Cuerpo de error estándar de la API (acompaña a un status HTTP 4xx/5xx). */
export interface ApiError {
  codigo: string;
  mensaje: string;
  /** Errores por campo: `{ correo: 'Ya existe una persona con ese correo' }`. */
  detalles?: Record<string, string>;
}

/** `GET /api/v1/salud`. */
export interface Salud {
  estado: 'ok';
  version: string;
  modo: 'mock' | 'servidor';
  ts: string;
}
