import { ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';

/**
 * Endpoints exclusivos del demo (no forman parte del contrato de la Fase 2):
 * la bandeja de correo simulada.
 */
export const rutasDemo: Ruta[] = [
  {
    metodo: 'GET',
    patron: '/demo/correos',
    handler: () => ok([...db.correos].sort((a, b) => b.enviadoEn.localeCompare(a.enviadoEn))),
  },
];
