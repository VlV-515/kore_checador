import { Checada, EstadoJornada, TipoChecada } from '../models';
import { diaClaveMx } from './fechas-mx';

/** Secuencia válida: fuera → ENTRADA → (INICIO_COMIDA → FIN_COMIDA)* → SALIDA → fuera. */
export const PERMITIDAS: Record<EstadoJornada, TipoChecada[]> = {
  fuera: ['ENTRADA'],
  en_jornada: ['INICIO_COMIDA', 'SALIDA'],
  en_comida: ['FIN_COMIDA'],
};

/** Estado después de la última checada (o `fuera` si no hay). */
export function estadoTras(tipo: TipoChecada | null | undefined): EstadoJornada {
  switch (tipo) {
    case 'ENTRADA':
    case 'FIN_COMIDA':
      return 'en_jornada';
    case 'INICIO_COMIDA':
      return 'en_comida';
    default:
      return 'fuera';
  }
}

export interface Jornada {
  /** Día de la ENTRADA en hora de México (`YYYY-MM-DD`): las que cruzan medianoche cuentan para ese día. */
  dia: string;
  checadas: Checada[];
  abierta: boolean;
  /** Le faltó la SALIDA (llegó otra ENTRADA): no suma el tramo sin cerrar. */
  incompleta?: boolean;
  minutosTrabajados: number;
  minutosComida: number;
}

const MINUTO = 60_000;

/**
 * Agrupa checadas (de una persona, ya en orden de `ts`) en jornadas y calcula horas:
 * de ENTRADA a SALIDA menos la comida. Una jornada abierta cuenta hasta `ahora`.
 */
export function agruparJornadas(
  checadas: readonly Checada[],
  ahora: Date | number = Date.now(),
): Jornada[] {
  const fin = typeof ahora === 'number' ? ahora : ahora.getTime();
  const jornadas: Jornada[] = [];
  let actual: Jornada | null = null;
  let desde: number | null = null;
  let tipoTramo: 'trabajo' | 'comida' | null = null;

  const cerrarTramo = (hasta: number) => {
    if (!actual || desde === null || tipoTramo === null) return;
    const minutos = Math.max(0, (hasta - desde) / MINUTO);
    if (tipoTramo === 'trabajo') actual.minutosTrabajados += minutos;
    else actual.minutosComida += minutos;
  };

  for (const c of checadas) {
    const t = new Date(c.ts).getTime();
    if (c.tipo === 'ENTRADA') {
      if (actual?.abierta) {
        // Jornada sin SALIDA: se cierra como incompleta y no suma horas hasta que se corrija.
        actual.abierta = false;
        actual.incompleta = true;
        actual.minutosTrabajados = 0;
      }
      actual = {
        dia: diaClaveMx(c.ts),
        checadas: [c],
        abierta: true,
        minutosTrabajados: 0,
        minutosComida: 0,
      };
      jornadas.push(actual);
      desde = t;
      tipoTramo = 'trabajo';
      continue;
    }
    if (!actual || !actual.abierta) continue; // checada huérfana: no suma horas
    actual.checadas.push(c);
    cerrarTramo(t);
    desde = t;
    if (c.tipo === 'INICIO_COMIDA') tipoTramo = 'comida';
    else if (c.tipo === 'FIN_COMIDA') tipoTramo = 'trabajo';
    else {
      actual.abierta = false;
      tipoTramo = null;
      desde = null;
    }
  }
  if (actual?.abierta) cerrarTramo(fin);
  for (const j of jornadas) {
    j.minutosTrabajados = Math.round(j.minutosTrabajados);
    j.minutosComida = Math.round(j.minutosComida);
  }
  return jornadas;
}

/** `7 h 05 min` / `45 min`. */
export function formatoHoras(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/** `07:05` (horas y minutos, para relojes y tablas). */
export function formatoHHMM(minutos: number): string {
  const total = Math.max(0, Math.floor(minutos));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
