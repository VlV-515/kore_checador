import { Checada, OrigenChecada, TipoChecada } from '../core/models';
import { diaSemanaMx, mxAUtc, partesMx } from '../core/utils/fechas-mx';
import { encadenar } from './checadas';
import type { PersonaDb } from './mock-db';
import { entre } from './prng';
import { ipDe } from './red';

const MIN = 60_000;
const DIA = 24 * 60 * MIN;

/** Semanas completas anteriores a la actual que cubre la semilla (además de la semana en curso). */
export const SEMANAS_SEMILLA = 2;

/** Personas que empiezan el día "fuera" para que el demo pueda registrar su Entrada. */
const SIN_CHECADAS_HOY = new Set(['p-001', 'p-003']);

const AGENTES_WEB = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
];
export const AGENTE_SLACK = 'Slackbot 1.0 (+https://api.slack.com/robots)';

/** Plan de un día en minutos desde la medianoche (hora de México); puede pasar de 1440 (nocturno). */
interface PlanDia {
  entrada: number;
  comida?: { inicio: number; duracion: number };
  salida?: number;
}

type Rand = () => number;

function planPara(patron: string, diaSemana: number, rand: Rand): PlanDia | null {
  const finDeSemana = diaSemana >= 6;
  const j = (n: number) => entre(rand, -n, n);
  switch (patron) {
    case 'temprano': {
      if (finDeSemana) return null;
      const e = 7 * 60 + j(10);
      return {
        entrada: e,
        comida: { inicio: 12 * 60 + j(10), duracion: 30 + entre(rand, 0, 10) },
        salida: e + 510 + j(15),
      };
    }
    case 'tarde': {
      if (finDeSemana) return null;
      const e = 11 * 60 + j(15);
      return {
        entrada: e,
        comida: { inicio: 15 * 60 + 30 + j(15), duracion: 45 + j(5) },
        salida: e + 525 + j(15),
      };
    }
    case 'partido': {
      if (finDeSemana) return null;
      return {
        entrada: 9 * 60 + j(10),
        comida: { inicio: 14 * 60 + j(10), duracion: 150 + j(10) },
        salida: 19 * 60 + 30 + j(15),
      };
    }
    case 'sobrecarga': {
      if (diaSemana === 7) return null;
      if (diaSemana === 6) return { entrada: 9 * 60 + j(10), salida: 14 * 60 + 30 + j(15) };
      return {
        entrada: 8 * 60 + j(10),
        comida: { inicio: 14 * 60 + j(10), duracion: 30 + j(5) },
        salida: 19 * 60 + 15 + j(20),
      };
    }
    case 'flexible': {
      if (diaSemana === 7 || (diaSemana === 6 && rand() < 0.7)) return null;
      const e = entre(rand, 8 * 60, 11 * 60);
      const neto = diaSemana === 6 ? entre(rand, 180, 240) : entre(rand, 450, 510);
      if (rand() < 0.5 || diaSemana === 6) return { entrada: e, salida: e + neto };
      const duracion = entre(rand, 30, 60);
      return {
        entrada: e,
        comida: { inicio: e + entre(rand, 180, 260), duracion },
        salida: e + neto + duracion,
      };
    }
    case 'nocturno': {
      if (finDeSemana) return null;
      return {
        entrada: 22 * 60 + j(10),
        comida: { inicio: 26 * 60 + j(10), duracion: 30 },
        salida: 30 * 60 + j(10),
      };
    }
    default: {
      // normal y abierta
      if (finDeSemana) return null;
      const e = 9 * 60 + j(15);
      return {
        entrada: e,
        comida: { inicio: 14 * 60 + j(20), duracion: 60 + j(10) },
        salida: e + 540 + j(20),
      };
    }
  }
}

/**
 * Checadas de las últimas dos semanas con patrones variados. A propósito: una jornada abierta de más de 12 h
 * (patrón `abierta`), una persona sobre el límite semanal (`sobrecarga`) y una nocturna que cruza medianoche.
 */
export async function generarChecadas(
  personas: PersonaDb[],
  ahora: Date,
  rand: Rand,
): Promise<Checada[]> {
  const hoy = partesMx(ahora);
  const inicioHoy = mxAUtc(hoy.anio, hoy.mes, hoy.dia).getTime();
  const resultado: Checada[] = [];

  for (const persona of personas) {
    if (persona.estado !== 'activo') continue;
    const agente = AGENTES_WEB[entre(rand, 0, AGENTES_WEB.length - 1)];
    const eventos: { tipo: TipoChecada; ts: number }[] = [];

    // Día laboral más reciente antes de hoy: ahí queda abierta la jornada del patrón `abierta`.
    let diaAbierta = -1;
    for (let d = 1; d <= 4; d++) {
      if (diaSemanaMx(inicioHoy - d * DIA + 12 * 60 * MIN) <= 5) {
        diaAbierta = d;
        break;
      }
    }

    // Desde el lunes de hace SEMANAS_SEMILLA semanas hasta hoy.
    const diasSemilla = diaSemanaMx(inicioHoy + 12 * 60 * MIN) + 7 * SEMANAS_SEMILLA;
    for (let d = diasSemilla - 1; d >= 0; d--) {
      const base = inicioHoy - d * DIA;
      const plan = planPara(persona.patron, diaSemanaMx(base + 12 * 60 * MIN), rand);
      if (!plan) continue;
      // Ausencia ocasional, nunca en los casos sembrados a propósito (jornada abierta y sobrecarga).
      const sembrado =
        persona.patron === 'sobrecarga' || (persona.patron === 'abierta' && d === diaAbierta);
      const ausente = rand() < 0.05;
      if (d > 0 && ausente && !sembrado) continue;
      if (d === 0 && SIN_CHECADAS_HOY.has(persona.id)) continue;
      if (persona.patron === 'abierta' && d < diaAbierta) continue;
      const at = (minutos: number) => base + minutos * MIN + entre(rand, 0, 59) * 1000;
      eventos.push({ tipo: 'ENTRADA', ts: at(plan.entrada) });
      if (persona.patron === 'abierta' && d === diaAbierta) continue; // nunca registró salida
      if (plan.comida) {
        eventos.push({ tipo: 'INICIO_COMIDA', ts: at(plan.comida.inicio) });
        eventos.push({ tipo: 'FIN_COMIDA', ts: at(plan.comida.inicio + plan.comida.duracion) });
      }
      if (plan.salida) eventos.push({ tipo: 'SALIDA', ts: at(plan.salida) });
    }

    let anterior: Checada | undefined;
    let n = 0;
    for (const e of eventos.filter((x) => x.ts <= ahora.getTime()).sort((a, b) => a.ts - b.ts)) {
      const slack = rand() < 0.08;
      const origen: OrigenChecada = slack ? 'slack' : 'web';
      n += 1;
      anterior = await encadenar(
        `chk-${persona.id}-${String(n).padStart(3, '0')}`,
        {
          personaId: persona.id,
          tipo: e.tipo,
          ts: new Date(e.ts).toISOString(),
          ip: ipDe(persona.id, slack ? 'slack' : 'web'),
          userAgent: slack ? AGENTE_SLACK : agente,
          origen,
        },
        anterior,
      );
      resultado.push(anterior);
    }
  }
  return resultado;
}
