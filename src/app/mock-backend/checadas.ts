import { Checada, MotivoRotura, OrigenChecada, TipoChecada } from '../core/models';
import { sha256Hex } from './cripto';

/** `hashPrev` de la primera checada de cada persona. */
export const HASH_GENESIS = '0'.repeat(64);

/** JSON canónico: llaves ordenadas, sin espacios; `undefined` se normaliza a `null`. */
export function jsonCanonico(valor: Record<string, unknown>): string {
  const ordenado = Object.keys(valor)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${JSON.stringify(valor[k] ?? null)}`);
  return `{${ordenado.join(',')}}`;
}

export interface DatosChecada {
  personaId: string;
  tipo: TipoChecada;
  ts: string;
  ip: string;
  userAgent: string;
  origen: OrigenChecada;
  corrigeA?: string;
}

/** `SHA-256(JSON canónico { personaId, tipo, ts, ip, userAgent, origen, corrigeA, hashPrev })`. */
export function hashChecada(datos: DatosChecada, hashPrev: string): Promise<string> {
  return sha256Hex(
    jsonCanonico({
      personaId: datos.personaId,
      tipo: datos.tipo,
      ts: datos.ts,
      ip: datos.ip,
      userAgent: datos.userAgent,
      origen: datos.origen,
      corrigeA: datos.corrigeA ?? null,
      hashPrev,
    }),
  );
}

/** Crea la checada encadenada al último hash de la persona (append-only). */
export async function encadenar(
  id: string,
  datos: DatosChecada,
  anterior: Checada | undefined,
): Promise<Checada> {
  const hashPrev = anterior?.hash ?? HASH_GENESIS;
  const hash = await hashChecada(datos, hashPrev);
  const { corrigeA, ...resto } = datos;
  return { id, ...resto, ...(corrigeA ? { corrigeA } : {}), hash, hashPrev };
}

/** Primera checada rota de una cadena (en orden de inserción) o `null` si toda la cadena verifica. */
export async function primeraRota(
  checadas: readonly Checada[],
): Promise<{ checada: Checada; posicion: number; motivo: MotivoRotura } | null> {
  let prev = HASH_GENESIS;
  for (const [i, c] of checadas.entries()) {
    if (c.hashPrev !== prev) return { checada: c, posicion: i + 1, motivo: 'enlace' };
    if ((await hashChecada(c, prev)) !== c.hash)
      return { checada: c, posicion: i + 1, motivo: 'hash' };
    prev = c.hash;
  }
  return null;
}

/** Verifica la cadena de una persona (en orden de inserción). */
export async function verificarCadena(checadas: readonly Checada[]): Promise<boolean> {
  return (await primeraRota(checadas)) === null;
}

/**
 * Una escritura a la vez por persona: validar + encadenar + guardar es atómico (lo usan checar y aprobar
 * correcciones). En Go: transacción con bloqueo de la fila de la persona.
 */
const colas = new Map<string, Promise<unknown>>();

export function enCola<T>(personaId: string, tarea: () => Promise<T>): Promise<T> {
  const previa = colas.get(personaId) ?? Promise.resolve();
  const actual = previa.then(tarea, tarea);
  colas.set(
    personaId,
    actual.catch(() => undefined),
  );
  return actual;
}
