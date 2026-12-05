import { Area, Lista } from '../../core/models';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

/** Catálogo de áreas, ordenado por nombre (catálogo corto: una sola página). */
function listar(ctx: ContextoPeticion) {
  requiereSesion(ctx);
  const items = [...db.areas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const lista: Lista<Area> = { items, total: items.length, pagina: 1, tamanoPagina: items.length };
  return ok(lista);
}

export const rutasAreas: Ruta[] = [{ metodo: 'GET', patron: '/areas', handler: listar }];
