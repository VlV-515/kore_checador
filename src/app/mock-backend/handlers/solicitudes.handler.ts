import {
  CrearSolicitudRequest,
  EstadoSolicitud,
  Lista,
  ResolverSolicitudRequest,
  Solicitud,
  TipoChecada,
} from '../../core/models';
import { enCola, encadenar } from '../checadas';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import { vigentes } from '../registro';
import type { Ruta } from '../router';
import { ipDe } from '../red';
import { requiereRol, requiereSesion } from '../sesion';
import { agenteDe } from './checadas.handler';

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
  if (estado && !ESTADOS.includes(estado)) {
    throw new ApiFalla(422, 'VALIDACION', 'Filtro no válido.', {
      estado: 'Usa pendiente, aprobada o rechazada',
    });
  }
  const personaId = persona.rol === 'admin' ? ctx.query.get('personaId') : persona.id;
  const items = db.solicitudes
    .filter((s) => !personaId || s.personaId === personaId)
    .filter((s) => !estado || s.estado === estado)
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
  else if (ts.getTime() < Date.now() - db.configuracion.retencionAnios * 365 * 24 * 3_600_000)
    detalles['ts'] =
      `Solo se corrigen registros de los últimos ${db.configuracion.retencionAnios} años`;
  if (motivo.length < MIN_MOTIVO)
    detalles['motivo'] = `Explica el motivo (mínimo ${MIN_MOTIVO} caracteres)`;
  if (datos.checadaId) {
    const propias = db.checadasDe(persona.id);
    const original = propias.find((c) => c.id === datos.checadaId);
    if (!original) detalles['checadaId'] = 'La checada no existe';
    else if (!vigentes(propias).some((c) => c.id === original.id))
      detalles['checadaId'] = 'Esa checada ya fue corregida';
    else if (datos.tipo && datos.tipo !== original.tipo)
      detalles['tipo'] = 'Debe ser del mismo tipo que la checada que corriges';
  }
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  if (
    datos.checadaId &&
    db.solicitudes.some((s) => s.checadaId === datos.checadaId && s.estado === 'pendiente')
  ) {
    throw new ApiFalla(
      409,
      'SOLICITUD_DUPLICADA',
      'Ya hay una solicitud pendiente para esa checada.',
    );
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

export const MIN_COMENTARIO_RECHAZO = 5;
const MAX_COMENTARIO = 500;

function comentarioDe(ctx: ContextoPeticion): string {
  const valor = ((ctx.cuerpo ?? {}) as ResolverSolicitudRequest).comentario;
  return typeof valor === 'string' ? valor.trim() : '';
}

function pendienteDe(ctx: ContextoPeticion): Solicitud {
  const solicitud = db.solicitudes.find((s) => s.id === ctx.params['id']);
  if (!solicitud) throw new ApiFalla(404, 'NO_ENCONTRADO', 'La solicitud no existe.');
  if (solicitud.estado !== 'pendiente') {
    throw new ApiFalla(409, 'SOLICITUD_RESUELTA', `Esta solicitud ya fue ${solicitud.estado}.`);
  }
  return solicitud;
}

/**
 * Aprueba: crea una checada nueva con la hora propuesta (y `corrigeA` si corrige una existente), encadenada al final
 * de la cadena de la persona. La original no se toca; deja de contar porque la corrección la reemplaza.
 */
function aprobar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const solicitud = pendienteDe(ctx);
  const comentario = comentarioDe(ctx);
  if (comentario.length > MAX_COMENTARIO) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', {
      comentario: `Máximo ${MAX_COMENTARIO} caracteres`,
    });
  }
  return enCola(solicitud.personaId, async () => {
    // Se revalida dentro de la cola (aprobar y rechazar comparten la cola de la persona): otra resolución pudo
    // llegar antes o corregir la misma checada.
    if (solicitud.estado !== 'pendiente') {
      throw new ApiFalla(409, 'SOLICITUD_RESUELTA', `Esta solicitud ya fue ${solicitud.estado}.`);
    }
    const cadena = db.checadasDe(solicitud.personaId);
    if (solicitud.checadaId && !vigentes(cadena).some((c) => c.id === solicitud.checadaId)) {
      throw new ApiFalla(
        409,
        'CHECADA_YA_CORREGIDA',
        'La checada que corrige ya fue reemplazada por otra corrección.',
      );
    }
    const checada = await encadenar(
      db.nuevoId('chk'),
      {
        personaId: solicitud.personaId,
        tipo: solicitud.tipo,
        ts: solicitud.ts,
        // Quien registra la corrección es el admin: su IP y su navegador.
        ip: ipDe(actor.id),
        userAgent: agenteDe(ctx),
        origen: 'web',
        ...(solicitud.checadaId ? { corrigeA: solicitud.checadaId } : {}),
      },
      cadena.at(-1),
    );
    db.checadas.push(checada);
    solicitud.estado = 'aprobada';
    solicitud.resueltaEn = new Date().toISOString();
    solicitud.resueltaPor = actor.id;
    solicitud.checadaCreadaId = checada.id;
    if (comentario) solicitud.comentario = comentario;
    db.registrar(actor.id, 'checada.corregida', 'checada', checada.id, undefined, {
      tipo: checada.tipo,
      ts: checada.ts,
      corrigeA: checada.corrigeA ?? null,
      solicitudId: solicitud.id,
    });
    db.registrar(
      actor.id,
      'solicitud.aprobada',
      'solicitud',
      solicitud.id,
      { estado: 'pendiente' },
      { estado: 'aprobada', checadaCreadaId: checada.id, comentario: comentario || null },
    );
    return ok(solicitud);
  });
}

/** Rechaza con comentario obligatorio; no crea ni cambia checadas. */
function rechazar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const solicitud = pendienteDe(ctx);
  const comentario = comentarioDe(ctx);
  if (comentario.length < MIN_COMENTARIO_RECHAZO || comentario.length > MAX_COMENTARIO) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', {
      comentario: `Explica el motivo del rechazo (${MIN_COMENTARIO_RECHAZO} a ${MAX_COMENTARIO} caracteres)`,
    });
  }
  // En la misma cola que aprobar: una aprobación en curso termina antes y aquí se ve resuelta.
  return enCola(solicitud.personaId, async () => {
    if (solicitud.estado !== 'pendiente') {
      throw new ApiFalla(409, 'SOLICITUD_RESUELTA', `Esta solicitud ya fue ${solicitud.estado}.`);
    }
    solicitud.estado = 'rechazada';
    solicitud.resueltaEn = new Date().toISOString();
    solicitud.resueltaPor = actor.id;
    solicitud.comentario = comentario;
    db.registrar(
      actor.id,
      'solicitud.rechazada',
      'solicitud',
      solicitud.id,
      { estado: 'pendiente' },
      { estado: 'rechazada', comentario },
    );
    return ok(solicitud);
  });
}

export const rutasSolicitudes: Ruta[] = [
  { metodo: 'GET', patron: '/solicitudes', handler: listar },
  { metodo: 'POST', patron: '/solicitudes', handler: crear },
  { metodo: 'POST', patron: '/solicitudes/:id/aprobar', handler: aprobar },
  { metodo: 'POST', patron: '/solicitudes/:id/rechazar', handler: rechazar },
];
