import { ChecadaRegistro, RegistroPersona, RegistrosPeriodo } from '../../core/models';
import { inicioDiaMx, lunesDe, sumarDias } from '../../core/utils/fechas-mx';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import { calcularDias, calcularSemana, vigentes } from '../registro';
import type { Ruta } from '../router';
import { requiereRol } from '../sesion';

/** Periodo máximo de una consulta (un trimestre). */
export const MAX_DIAS_PERIODO = 93;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 86_400_000;

export function fechaValida(valor: string | null): valor is string {
  if (!valor || !FECHA.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

/**
 * Registros por persona y periodo (fechas de México, ambos extremos incluidos): horas por día con las reglas de Mi
 * registro, todas las checadas (las reemplazadas marcadas con `corregidaPor`), solicitudes y confirmaciones.
 * Sin `personaId` ni `areaId`: todas las personas activas, y las de baja con checadas en el periodo.
 */
function consultar(ctx: ContextoPeticion) {
  requiereRol(ctx, 'admin');
  const q = ctx.query;
  const desde = q.get('desde');
  const hasta = q.get('hasta');
  const personaId = q.get('personaId');
  const areaId = q.get('areaId');
  const detalles: Record<string, string> = {};
  if (!fechaValida(desde)) detalles['desde'] = 'Usa una fecha AAAA-MM-DD';
  if (!fechaValida(hasta)) detalles['hasta'] = 'Usa una fecha AAAA-MM-DD';
  if (fechaValida(desde) && fechaValida(hasta)) {
    const dias = Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA_MS) + 1;
    if (dias < 1) detalles['hasta'] = 'Debe ser igual o posterior a la fecha inicial';
    else if (dias > MAX_DIAS_PERIODO)
      detalles['hasta'] = `El periodo es de máximo ${MAX_DIAS_PERIODO} días`;
  }
  if (personaId && !db.personas.some((p) => p.id === personaId))
    detalles['personaId'] = 'La persona no existe';
  if (areaId && !db.areas.some((a) => a.id === areaId)) detalles['areaId'] = 'El área no existe';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa el periodo y los filtros.', detalles);
  }
  const d = desde as string;
  const h = hasta as string;
  const numeroDias = Math.round((Date.parse(h) - Date.parse(d)) / DIA_MS) + 1;
  const inicio = inicioDiaMx(d).getTime();
  const fin = inicioDiaMx(sumarDias(h, 1)).getTime();
  const enPeriodo = (ts: string) => {
    const t = Date.parse(ts);
    return t >= inicio && t < fin;
  };
  const ahora = new Date();
  const { alertaJornadaHoras } = db.configuracion;
  const semanas: string[] = [];
  for (let l = lunesDe(inicioDiaMx(d)); l <= h; l = sumarDias(l, 7)) semanas.push(l);

  const personas: RegistroPersona[] = db.personas
    .filter((p) => p.estado !== 'invitado' && (!personaId || p.id === personaId))
    .filter((p) => !areaId || p.areaId === areaId)
    .map((p): RegistroPersona => {
      const todas = db.checadasDe(p.id);
      const dias = calcularDias(vigentes(todas), d, numeroDias, ahora, alertaJornadaHoras);
      const corregidaPor = new Map(todas.filter((c) => c.corrigeA).map((c) => [c.corrigeA!, c.id]));
      const solicitudPor = new Map(
        db.solicitudes
          .filter((s) => s.personaId === p.id && s.checadaCreadaId)
          .map((s) => [s.checadaCreadaId!, s.id]),
      );
      const checadas = todas
        .filter((c) => enPeriodo(c.ts))
        .sort((a, b) => a.ts.localeCompare(b.ts))
        .map((c): ChecadaRegistro => {
          const reemplazo = corregidaPor.get(c.id);
          const solicitud = solicitudPor.get(c.id);
          return {
            ...c,
            ...(reemplazo ? { corregidaPor: reemplazo } : {}),
            ...(solicitud ? { solicitudId: solicitud } : {}),
          };
        });
      return {
        personaId: p.id,
        nombre: p.nombre,
        correo: p.correo,
        areaId: p.areaId,
        areaNombre: db.areas.find((a) => a.id === p.areaId)?.nombre ?? '',
        estado: p.estado,
        minutosTotales: dias.reduce((s, x) => s + x.minutosTrabajados, 0),
        dias,
        checadas,
        semanas: semanas.map((semana) => {
          const c = db.confirmaciones.find((x) => x.personaId === p.id && x.semana === semana);
          if (!c) return { semana };
          const actual = calcularSemana(vigentes(todas), semana, ahora, alertaJornadaHoras);
          return {
            semana,
            confirmadaEn: c.confirmadaEn,
            minutosConfirmados: c.minutosTotales,
            minutosActuales: actual.minutosTotales,
          };
        }),
        solicitudes: db.solicitudes
          .filter((s) => s.personaId === p.id && enPeriodo(s.ts))
          .sort((a, b) => a.ts.localeCompare(b.ts)),
      };
    })
    // Una persona de baja solo aparece en la consulta general si tiene checadas en el periodo.
    .filter((r) => personaId || r.estado !== 'baja' || r.checadas.length > 0)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  const respuesta: RegistrosPeriodo = {
    desde: d,
    hasta: h,
    generadoEn: ahora.toISOString(),
    personas,
  };
  return ok(respuesta);
}

export const rutasRegistros: Ruta[] = [{ metodo: 'GET', patron: '/registros', handler: consultar }];
