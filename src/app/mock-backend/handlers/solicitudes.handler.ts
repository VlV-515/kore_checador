import {
  CrearSolicitudRequest,
  EstadoSolicitud,
  Lista,
  Solicitud,
  TipoChecada,
} from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

const TIPOS: TipoChecada[] = ['ENTRADA', 'INICIO_COMIDA', 'FIN_COMIDA', 'SALIDA'];
const ESTADOS: EstadoSolicitud[] = ['pendiente', 'aprobada', 'rechazada'];
export const MIN_MOTIVO = 10;

/** Paginación estándar de listas (`pagina` desde 1). */
export function paginar<T>(items: T[], ctx: ContextoPeticion, porDefecto = 20): Lista<T> {
  const pagina = Math.max(1, Number(ctx.query.get('pagina')) || 1);
  const tamanoPagina = Math.min(
    100,
    Math.max(1, Number(ctx.query.get('tamanoPagina')) || porDefecto),
  );
  return {
    items: items.slice((pagina - 1) * tamanoPagina, pagina * tamanoPagina),
    total: items.length,
    pagina,
    tamanoPagina,
  };
}

/** Empleado: solo las suyas. Admin: todas, con filtro opcional `personaId`. Filtro `estado`. */
function listar(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const estado = ctx.query.get('estado') as EstadoSolicitud | null;
  const personaId = persona.rol === 'admin' ? ctx.query.get('personaId') : persona.id;
  const items = db.solicitudes
    .filter((s) => !personaId || s.personaId === personaId)
    .filter((s) => !estado || !ESTADOS.includes(estado) || s.estado === estado)
    .sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
  return ok(paginar(items, ctx));
}

function crear(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const datos = (ctx.cuerpo ?? {}) as Partial<CrearSolicitudRequest>;
  const detalles: Record<string, string> = {};
  const motivo = typeof datos.motivo === 'string' ? datos.motivo.trim() : '';
  const ts = typeof datos.ts === 'string' ? new Date(datos.ts) : null;
  if (!datos.tipo || !TIPOS.includes(datos.tipo)) detalles['tipo'] = 'Elige un tipo de checada';
  if (!ts || Number.isNaN(ts.getTime())) detalles['ts'] = 'Indica fecha y hora';
  else if (ts.getTime() > Date.now()) detalles['ts'] = 'No puede ser una hora futura';
  if (motivo.length < MIN_MOTIVO)
    detalles['motivo'] = `Explica el motivo (mínimo ${MIN_MOTIVO} caracteres)`;
  if (datos.checadaId) {
    const original = db.checadas.find((c) => c.id === datos.checadaId);
    if (!original || original.personaId !== persona.id)
      detalles['checadaId'] = 'La checada no existe';
  }
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  const solicitud: Solicitud = {
    id: db.nuevoId('sol'),
    personaId: persona.id,
    tipo: datos.tipo as TipoChecada,
    ts: ts!.toISOString(),
    motivo,
    estado: 'pendiente',
    creadaEn: new Date().toISOString(),
    ...(datos.checadaId ? { checadaId: datos.checadaId } : {}),
  };
  db.solicitudes.push(solicitud);
  db.registrar(persona.id, 'solicitud.creada', 'solicitud', solicitud.id, undefined, {
    tipo: solicitud.tipo,
    ts: solicitud.ts,
    checadaId: solicitud.checadaId ?? null,
  });
  return creado(solicitud);
}

export const rutasSolicitudes: Ruta[] = [
  { metodo: 'GET', patron: '/solicitudes', handler: listar },
  { metodo: 'POST', patron: '/solicitudes', handler: crear },
];
