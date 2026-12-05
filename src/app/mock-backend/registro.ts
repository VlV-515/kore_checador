import { Checada, DiaRegistro } from '../core/models';
import { inicioDiaMx, sumarDias } from '../core/utils/fechas-mx';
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
  const limite = alertaJornadaHoras * 3_600_000;
  const jornadas = agruparJornadas(checadasVigentes, ahora).map((j) => {
    const vencida = j.abierta && ahora.getTime() - new Date(j.checadas[0].ts).getTime() > limite;
    return vencida ? { ...j, minutosTrabajados: 0, vencida } : { ...j, vencida: false };
  });
  const dias: DiaRegistro[] = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i);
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
  return {
    dias,
    minutosTotales: dias.reduce((s, d) => s + d.minutosTrabajados, 0),
    cerrada: inicioDiaMx(sumarDias(lunes, 7)).getTime() <= ahora.getTime(),
  };
}
