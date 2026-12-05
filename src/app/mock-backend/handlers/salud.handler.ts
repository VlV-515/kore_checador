import { Salud } from '../../core/models';
import { ok } from '../contexto';
import type { Ruta } from '../router';

/** `GET /api/v1/salud` — prueba de vida del backend (sin autenticación). */
export const rutasSalud: Ruta[] = [
  {
    metodo: 'GET',
    patron: '/salud',
    handler: () => {
      const salud: Salud = {
        estado: 'ok',
        version: '1.0.0',
        modo: 'mock',
        ts: new Date().toISOString(),
      };
      return ok(salud);
    },
  },
];
