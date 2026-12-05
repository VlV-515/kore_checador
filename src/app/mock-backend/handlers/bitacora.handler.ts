import {
  BitacoraEntrada,
  ChecadaRota,
  EntidadBitacora,
  VerificacionIntegridad,
} from '../../core/models';
import { inicioDiaMx, sumarDias } from '../../core/utils/fechas-mx';
import { ApiFalla } from '../api-falla';
import { primeraRota } from '../checadas';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereRol } from '../sesion';
import { fechaValida } from './registros.handler';
import { paginar } from './solicitudes.handler';

export const ENTIDADES_BITACORA: EntidadBitacora[] = [
  'sesion',
  'persona',
  'invitacion',
  'checada',
  'solicitud',
  'confirmacionSemana',
  'area',
  'configuracion',
];

/**
 * Bitácora, de la más reciente a la más antigua. Filtros: `actorId`, `entidad`, `entidadId`, `accion` y periodo
 * `desde`/`hasta` (fechas de México, ambos extremos incluidos). Paginada (20 por defecto, máximo 100).
 */
function listar(ctx: ContextoPeticion) {
  requiereRol(ctx, 'admin');
  const q = ctx.query;
  const actorId = q.get('actorId');
  const entidad = q.get('entidad');
  const entidadId = q.get('entidadId');
  const accion = q.get('accion');
  const desde = q.get('desde');
  const hasta = q.get('hasta');
  const detalles: Record<string, string> = {};
  if (actorId && !db.personas.some((p) => p.id === actorId))
    detalles['actorId'] = 'La persona no existe';
  if (entidad && !ENTIDADES_BITACORA.includes(entidad as EntidadBitacora))
    detalles['entidad'] = 'Entidad desconocida';
  if (desde && !fechaValida(desde)) detalles['desde'] = 'Usa una fecha AAAA-MM-DD';
  if (hasta && !fechaValida(hasta)) detalles['hasta'] = 'Usa una fecha AAAA-MM-DD';
  if (desde && hasta && fechaValida(desde) && fechaValida(hasta) && hasta < desde)
    detalles['hasta'] = 'Debe ser igual o posterior a la fecha inicial';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los filtros.', detalles);
  }
  const inicio = desde ? inicioDiaMx(desde).getTime() : -Infinity;
  const fin = hasta ? inicioDiaMx(sumarDias(hasta, 1)).getTime() : Infinity;
  const nombres = new Map(db.personas.map((p) => [p.id, p.nombre]));
  const items: BitacoraEntrada[] = db.bitacora
    .filter((b) => {
      if (actorId && b.actorId !== actorId) return false;
      if (entidad && b.entidad !== entidad) return false;
      if (entidadId && b.entidadId !== entidadId) return false;
      if (accion && b.accion !== accion) return false;
      const t = Date.parse(b.ts);
      return t >= inicio && t < fin;
    })
    // Orden estable: por fecha y, a igual fecha, por orden de inserción (lo último primero).
    .map((b, i) => ({ b, i }))
    .sort((x, y) => y.b.ts.localeCompare(x.b.ts) || y.i - x.i)
    .map(({ b }) => ({ ...b, actorNombre: b.actorId ? (nombres.get(b.actorId) ?? null) : null }));
  return ok(paginar(items, ctx));
}

/**
 * Recalcula la cadena de hashes de cada persona (en orden de inserción) y reporta la primera checada rota de cada
 * cadena. Queda en la bitácora (`integridad.verificada`).
 */
async function verificar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const rotas: ChecadaRota[] = [];
  let personas = 0;
  let checadas = 0;
  for (const persona of db.personas) {
    const cadena = db.checadasDe(persona.id);
    if (!cadena.length) continue;
    personas += 1;
    checadas += cadena.length;
    const rota = await primeraRota(cadena);
    if (rota) {
      rotas.push({
        personaId: persona.id,
        nombre: persona.nombre,
        checadaId: rota.checada.id,
        ts: rota.checada.ts,
        posicion: rota.posicion,
        motivo: rota.motivo,
      });
    }
  }
  const resultado: VerificacionIntegridad = {
    verificadaEn: new Date().toISOString(),
    ok: rotas.length === 0,
    personas,
    checadas,
    rotas: rotas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  };
  db.registrar(actor.id, 'integridad.verificada', 'checada', null, undefined, {
    ok: resultado.ok,
    personas,
    checadas,
    rotas: rotas.map((r) => r.checadaId),
  });
  return ok(resultado);
}

export const rutasBitacora: Ruta[] = [
  { metodo: 'GET', patron: '/bitacora', handler: listar },
  { metodo: 'POST', patron: '/bitacora/verificacion', handler: verificar },
];
