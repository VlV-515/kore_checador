import { Checada, ConfirmacionSemana, Solicitud, TipoChecada } from '../core/models';
import { diaClaveMx, inicioDiaMx, lunesDe, sumarDias } from '../core/utils/fechas-mx';
import { calcularSemana, vigentes } from './registro';

const HORA = 3_600_000;

interface SolicitudSemilla {
  personaId: string;
  /** Semanas hacia atrás (0 = actual) y día (0 = lunes). */
  semana: number;
  dia: number;
  tipo: TipoChecada;
  /** Hora propuesta (México), en horas decimales. */
  hora: number;
  motivo: string;
  estado: Solicitud['estado'];
  comentario?: string;
}

/**
 * Solicitudes: la empleada demo tiene una pendiente hace dos semanas (para que no pueda confirmarla) y hay
 * pendientes de otras personas para el admin. Una rechazada muestra el comentario obligatorio.
 */
const SOLICITUDES: SolicitudSemilla[] = [
  {
    personaId: 'p-003',
    semana: 2,
    dia: 2,
    tipo: 'SALIDA',
    hora: 18.5,
    estado: 'pendiente',
    motivo: 'Olvidé registrar mi salida al terminar la junta con el cliente.',
  },
  {
    personaId: 'p-005',
    semana: 1,
    dia: 1,
    tipo: 'ENTRADA',
    hora: 11,
    estado: 'pendiente',
    motivo: 'Se cayó el internet en casa y no pude checar a tiempo.',
  },
  {
    personaId: 'p-010',
    semana: 1,
    dia: 3,
    tipo: 'INICIO_COMIDA',
    hora: 13.5,
    estado: 'pendiente',
    motivo: 'Salí a comer a la 1:30 pero registré tarde por estar en una llamada.',
  },
  {
    personaId: 'p-019',
    semana: 0,
    dia: 0,
    tipo: 'FIN_COMIDA',
    hora: 16,
    estado: 'pendiente',
    motivo: 'Terminé la comida antes y olvidé registrarlo.',
  },
  {
    personaId: 'p-012',
    semana: 1,
    dia: 4,
    tipo: 'SALIDA',
    hora: 20,
    estado: 'rechazada',
    motivo: 'Me quedé trabajando en el cierre del sprint.',
    comentario: 'No hay evidencia de actividad después de las 18:00; habla con tu líder.',
  },
];

/** Personas que ya confirmaron la semana de hace dos semanas y la anterior. */
const CONFIRMAN_HACE_DOS = [
  'p-004',
  'p-005',
  'p-006',
  'p-008',
  'p-009',
  'p-010',
  'p-011',
  'p-012',
  'p-013',
  'p-014',
  'p-015',
  'p-016',
  'p-017',
  'p-018',
  'p-020',
  'p-021',
];
const CONFIRMAN_ANTERIOR = ['p-004', 'p-006', 'p-009', 'p-011', 'p-013', 'p-017', 'p-018', 'p-020'];

export function generarSolicitudesYConfirmaciones(
  checadas: Checada[],
  ahora: Date,
  alertaJornadaHoras: number,
): { solicitudes: Solicitud[]; confirmaciones: ConfirmacionSemana[] } {
  const lunesActual = lunesDe(ahora);
  const solicitudes = SOLICITUDES.map((s, i): Solicitud => {
    let ts = new Date(
      inicioDiaMx(sumarDias(lunesActual, -7 * s.semana + s.dia)).getTime() + s.hora * HORA,
    );
    // Si "hoy" es muy temprano en la semana, la propuesta de la semana actual se mueve a la anterior.
    if (ts.getTime() > ahora.getTime() - HORA) ts = new Date(ts.getTime() - 7 * 24 * HORA);
    const creada = new Date(Math.min(ts.getTime() + 15 * HORA, ahora.getTime() - HORA));
    // Si la persona ya tiene una checada vigente de ese tipo ese día, la solicitud la corrige (con `checadaId`):
    // así aprobarla la reemplaza en vez de duplicarla.
    const dia = diaClaveMx(ts);
    const original = vigentes(checadas.filter((c) => c.personaId === s.personaId)).find(
      (c) => c.tipo === s.tipo && diaClaveMx(c.ts) === dia,
    );
    const base: Solicitud = {
      id: `sol-${String(i + 1).padStart(3, '0')}`,
      personaId: s.personaId,
      tipo: s.tipo,
      ts: ts.toISOString(),
      motivo: s.motivo,
      estado: s.estado,
      creadaEn: creada.toISOString(),
      ...(original ? { checadaId: original.id } : {}),
    };
    if (s.estado !== 'pendiente') {
      base.resueltaEn = new Date(
        Math.min(creada.getTime() + 20 * HORA, ahora.getTime() - HORA / 2),
      ).toISOString();
      base.resueltaPor = 'p-001';
      base.comentario = s.comentario;
    }
    return base;
  });

  const confirmaciones: ConfirmacionSemana[] = [];
  const confirmar = (personaId: string, semanasAtras: number) => {
    const semana = sumarDias(lunesActual, -7 * semanasAtras);
    const propias = vigentes(checadas.filter((c) => c.personaId === personaId));
    const { minutosTotales } = calcularSemana(propias, semana, ahora, alertaJornadaHoras);
    confirmaciones.push({
      id: `conf-${personaId}-${semana}`,
      personaId,
      semana,
      // El lunes siguiente a media mañana, nunca en el futuro.
      confirmadaEn: new Date(
        Math.min(
          inicioDiaMx(sumarDias(semana, 7)).getTime() + 10 * HORA,
          ahora.getTime() - HORA / 4,
        ),
      ).toISOString(),
      minutosTotales,
    });
  };
  CONFIRMAN_HACE_DOS.forEach((p) => confirmar(p, 2));
  CONFIRMAN_ANTERIOR.forEach((p) => confirmar(p, 1));
  return { solicitudes, confirmaciones };
}
