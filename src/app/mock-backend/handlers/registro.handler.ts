import { ConfirmacionSemana, MotivoNoConfirmable, SemanaRegistro } from '../../core/models';
import { esLunes } from '../../core/utils/fechas-mx';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import { calcularSemana, lunesAfectado, vigentes } from '../registro';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

const MENSAJES: Record<MotivoNoConfirmable, string> = {
  SEMANA_EN_CURSO: 'Solo puedes confirmar semanas cerradas: esta termina el domingo.',
  JORNADA_ABIERTA:
    'Tienes una jornada abierta en esta semana: registra tu salida antes de confirmar.',
  SOLICITUDES_PENDIENTES: 'Tienes solicitudes de corrección pendientes en esta semana.',
  YA_CONFIRMADA: 'Ya confirmaste esta semana.',
};

function lunesValido(ctx: ContextoPeticion): string {
  const lunes = ctx.params['lunes'];
  if (!esLunes(lunes)) {
    throw new ApiFalla(422, 'VALIDACION', 'La semana debe indicarse con la fecha de su lunes.', {
      lunes: 'Formato YYYY-MM-DD y debe ser lunes',
    });
  }
  return lunes;
}

/** Semana de la persona con sus reglas de confirmación (fuente única para GET y POST). */
export function semanaDe(personaId: string, lunes: string, ahora = new Date()): SemanaRegistro {
  const propias = db.checadasDe(personaId);
  const calculo = calcularSemana(
    vigentes(propias),
    lunes,
    ahora,
    db.configuracion.alertaJornadaHoras,
  );
  const confirmacion =
    db.confirmaciones.find((c) => c.personaId === personaId && c.semana === lunes) ?? null;
  const solicitudesPendientes = db.solicitudes.filter(
    (s) =>
      s.personaId === personaId && s.estado === 'pendiente' && lunesAfectado(s, propias) === lunes,
  ).length;
  const motivo: MotivoNoConfirmable | undefined = confirmacion
    ? 'YA_CONFIRMADA'
    : !calculo.cerrada
      ? 'SEMANA_EN_CURSO'
      : calculo.dias.some((d) => d.abierta && !d.abiertaVencida)
        ? 'JORNADA_ABIERTA'
        : solicitudesPendientes
          ? 'SOLICITUDES_PENDIENTES'
          : undefined;
  return {
    semana: lunes,
    ...calculo,
    limiteMinutos: db.configuracion.limiteSemanalHoras * 60,
    confirmacion,
    solicitudesPendientes,
    puedeConfirmar: !motivo,
    ...(motivo ? { motivoNoConfirmable: motivo } : {}),
  };
}

function verSemana(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  return ok(semanaDe(persona.id, lunesValido(ctx)));
}

function confirmar(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const semana = semanaDe(persona.id, lunesValido(ctx));
  if (semana.motivoNoConfirmable) {
    throw new ApiFalla(409, semana.motivoNoConfirmable, MENSAJES[semana.motivoNoConfirmable]);
  }
  const confirmacion: ConfirmacionSemana = {
    id: db.nuevoId('conf'),
    personaId: persona.id,
    semana: semana.semana,
    confirmadaEn: new Date().toISOString(),
    minutosTotales: semana.minutosTotales,
  };
  db.confirmaciones.push(confirmacion);
  db.registrar(persona.id, 'semana.confirmada', 'confirmacionSemana', confirmacion.id, undefined, {
    semana: confirmacion.semana,
    minutosTotales: confirmacion.minutosTotales,
  });
  return creado(confirmacion);
}

export const rutasRegistro: Ruta[] = [
  { metodo: 'GET', patron: '/registro/semanas/:lunes', handler: verSemana },
  { metodo: 'POST', patron: '/registro/semanas/:lunes/confirmacion', handler: confirmar },
];
