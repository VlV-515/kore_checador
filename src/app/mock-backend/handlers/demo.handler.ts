import type { AlteracionDemo, CorreoSimulado, Lista } from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion } from '../contexto';
import { ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

/** Persona cuya cadena se altera por defecto en el demo (la empleada demo). */
const PERSONA_DEMO = 'p-003';

/**
 * Simula una manipulación directa de la base: suma 7 minutos al `ts` de una checada SIN recalcular su hash ni dejar
 * rastro en la bitácora (quien altera la base no pasa por la API). Sirve para ver que "Verificar integridad" la
 * detecta. Body opcional `{ checadaId }`; por defecto, una checada a media cadena de la empleada demo.
 */
function alterarChecada(ctx: ContextoPeticion) {
  requiereSesion(ctx);
  const pedido = (ctx.cuerpo as { checadaId?: unknown } | null)?.checadaId;
  let checada = typeof pedido === 'string' ? db.checadas.find((c) => c.id === pedido) : undefined;
  if (typeof pedido === 'string' && !checada) {
    throw new ApiFalla(404, 'NO_ENCONTRADO', 'La checada no existe.');
  }
  if (!checada) {
    const cadena = db.checadasDe(PERSONA_DEMO);
    checada = cadena[Math.floor(cadena.length / 2)];
  }
  if (!checada) throw new ApiFalla(409, 'SIN_CHECADAS', 'No hay checadas para alterar.');
  const tsAntes = checada.ts;
  checada.ts = new Date(Date.parse(tsAntes) + 7 * 60_000).toISOString();
  const persona = db.personas.find((p) => p.id === checada.personaId);
  const resultado: AlteracionDemo = {
    checadaId: checada.id,
    personaId: checada.personaId,
    nombre: persona?.nombre ?? '',
    tsAntes,
    tsDespues: checada.ts,
  };
  return ok(resultado);
}

/**
 * Endpoints exclusivos del demo (no forman parte del contrato de la Fase 2):
 * la bandeja de correo simulada y la alteración de una checada.
 */
export const rutasDemo: Ruta[] = [
  {
    metodo: 'GET',
    patron: '/demo/correos',
    handler: () => {
      const items = [...db.correos].sort((a, b) => b.enviadoEn.localeCompare(a.enviadoEn));
      const lista: Lista<CorreoSimulado> = {
        items,
        total: items.length,
        pagina: 1,
        tamanoPagina: items.length,
      };
      return ok(lista);
    },
  },
  { metodo: 'POST', patron: '/demo/checadas/alterar', handler: alterarChecada },
];
