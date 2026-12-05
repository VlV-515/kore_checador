import { Checada, DiaRegistro, Solicitud } from '../core/models';
import { inicioDiaMx, lunesDe, sumarDias } from '../core/utils/fechas-mx';
import { agruparJornadas } from '../core/utils/horas';

/**
 * Checadas vigentes de una persona, en orden de hora: una checada corregida (otra la referencia con `corrigeA`)
 * se reemplaza por su corrección. El original no se modifica ni se borra.
 */
export function vigentes(checadas: readonly Checada[]): Checada[] {
  const corregidas = new Set(checadas.filter((c) => c.corrigeA).map((c) => c.corrigeA));
  return checadas.filter((c) => !corregidas.has(c.id)).sort((a, b) => a.ts.localeCompare(b.ts));
}

export interface CalculoSemana {
  dias: DiaRegistro[];
  minutosTotales: number;
  /** El domingo ya terminó (México). */
  cerrada: boolean;
}

/**
 * Horas por día de la semana que empieza en `lunes` (las jornadas cuentan para el día de su ENTRADA). Una jornada
 * abierta suma hasta `ahora` mientras no pase de `alertaJornadaHoras`; después se considera olvidada y no suma.
 */
export function calcularSemana(
  checadasVigentes: readonly Checada[],
  lunes: string,
  ahora: Date,
  alertaJornadaHoras: number,
): CalculoSemana {
  const dias = calcularDias(checadasVigentes, lunes, 7, ahora, alertaJornadaHoras);
  return {
    dias,
    minutosTotales: dias.reduce((s, d) => s + d.minutosTrabajados, 0),
    cerrada: inicioDiaMx(sumarDias(lunes, 7)).getTime() <= ahora.getTime(),
  };
}

/**
 * Horas de `numeroDias` días desde `desde` (México), con las reglas de la semana: cada jornada cuenta para el día de
 * su ENTRADA y una abierta por más de `alertaJornadaHoras` no suma.
 */
export function calcularDias(
  checadasVigentes: readonly Checada[],
  desde: string,
  numeroDias: number,
  ahora: Date,
  alertaJornadaHoras: number,
): DiaRegistro[] {
  const limite = alertaJornadaHoras * 3_600_000;
  const jornadas = agruparJornadas(checadasVigentes, ahora).map((j) => {
    const vencida = j.abierta && ahora.getTime() - new Date(j.checadas[0].ts).getTime() > limite;
    return vencida ? { ...j, minutosTrabajados: 0, vencida } : { ...j, vencida: false };
  });
  return Array.from({ length: numeroDias }, (_, i) => {
    const fecha = sumarDias(desde, i);
    const delDia = jornadas.filter((j) => j.dia === fecha);
    return {
      fecha,
      checadas: delDia.flatMap((j) => j.checadas),
      minutosTrabajados: delDia.reduce((s, j) => s + j.minutosTrabajados, 0),
      minutosComida: delDia.reduce((s, j) => s + j.minutosComida, 0),
      incompleta: delDia.some((j) => j.incompleta),
      abierta: delDia.some((j) => j.abierta),
      abiertaVencida: delDia.some((j) => j.vencida),
    };
  });
}

const VENTANA_JORNADA_MS = 24 * 3_600_000;

/**
 * Lunes de la semana a la que afecta una solicitud, con la misma regla que las horas: una jornada cuenta para el día
 * de su ENTRADA. Si corrige una checada, manda la jornada de la checada original; si no, una ENTRADA cuenta en su día y
 * cualquier otro tipo en el de la última ENTRADA vigente de las 24 h previas (o en su propio día si no hay).
 */
export function lunesAfectado(
  solicitud: Pick<Solicitud, 'tipo' | 'ts' | 'checadaId'>,
  checadasPersona: readonly Checada[],
): string {
  const original = solicitud.checadaId
    ? checadasPersona.find((c) => c.id === solicitud.checadaId)
    : undefined;
  const tipo = original?.tipo ?? solicitud.tipo;
  const ts = original?.ts ?? solicitud.ts;
  if (tipo === 'ENTRADA') return lunesDe(ts);
  const t = new Date(ts).getTime();
  const entrada = vigentes(checadasPersona)
    .filter((c) => c.tipo === 'ENTRADA')
    .map((c) => new Date(c.ts).getTime())
    .filter((e) => e <= t && t - e <= VENTANA_JORNADA_MS)
    .pop();
  return lunesDe(entrada ?? t);
}
