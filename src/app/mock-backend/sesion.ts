import { Rol } from '../core/models';
import { ApiFalla } from './api-falla';
import type { ContextoPeticion } from './contexto';
import { PersonaDb, db } from './mock-db';

/** Vigencia del token de sesión. */
export const VIGENCIA_SESION_MS = 8 * 3_600_000;
const SECRETO_MOCK = 'kore-checador-demo';

interface PayloadToken {
  sub: string;
  rol: Rol;
  iat: number;
  exp: number;
}

function base64Url(texto: string): string {
  const binario = String.fromCharCode(...new TextEncoder().encode(texto));
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function desdeBase64Url(texto: string): string {
  const normal = texto.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(normal), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** FNV-1a de 32 bits: "firma" del JWT falso (no es seguridad real, es un demo). */
function firmar(contenido: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < contenido.length; i++) {
    hash ^= contenido.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return base64Url(hash.toString(16));
}

/** JWT falso `header.payload.firma` con `sub`, `rol` y `exp` (segundos). */
export function emitirToken(persona: PersonaDb, ahora = Date.now()): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: PayloadToken = {
    sub: persona.id,
    rol: persona.rol,
    iat: Math.floor(ahora / 1000),
    exp: Math.floor((ahora + VIGENCIA_SESION_MS) / 1000),
  };
  const cuerpo = `${header}.${base64Url(JSON.stringify(payload))}`;
  return `${cuerpo}.${firmar(cuerpo + SECRETO_MOCK)}`;
}

/** Valida el token: firma, expiración y que la persona siga activa. */
export function leerToken(token: string): PersonaDb | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [header, payload, firma] = partes;
  if (firmar(`${header}.${payload}${SECRETO_MOCK}`) !== firma) return null;
  try {
    const datos = JSON.parse(desdeBase64Url(payload)) as PayloadToken;
    if (datos.exp * 1000 < Date.now()) return null;
    const persona = db.personas.find((p) => p.id === datos.sub);
    return persona && persona.estado === 'activo' ? persona : null;
  } catch {
    return null;
  }
}

/** Persona autenticada del request o 401. */
export function requiereSesion(ctx: ContextoPeticion): PersonaDb {
  const auth = ctx.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const persona = token ? leerToken(token) : null;
  if (!persona) {
    throw new ApiFalla(401, 'SESION_EXPIRADA', 'Tu sesión expiró. Vuelve a iniciar sesión.');
  }
  return persona;
}

/** Persona autenticada con el rol pedido o 403. */
export function requiereRol(ctx: ContextoPeticion, rol: Rol): PersonaDb {
  const persona = requiereSesion(ctx);
  if (persona.rol !== rol) {
    throw new ApiFalla(403, 'SIN_PERMISO', 'No tienes permiso para realizar esta acción.');
  }
  return persona;
}

/** IP simulada estable por persona, de los rangos de documentación (RFC 5737). */
export function ipDe(personaId: string, rango: 'web' | 'slack' = 'web'): string {
  let n = 0;
  for (const c of personaId) n = (n * 31 + c.charCodeAt(0)) % 251;
  return rango === 'web' ? `203.0.113.${n + 2}` : `198.51.100.${n + 2}`;
}
