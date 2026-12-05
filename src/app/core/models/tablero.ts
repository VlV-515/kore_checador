import { EstadoJornada } from './checada';

/** Persona activa con su estado de ahora y sus horas (día y semana en curso). */
export interface PersonaTablero {
  id: string;
  nombre: string;
  areaId: string;
  estado: EstadoJornada;
  /** Hora de la última checada vigente (desde cuándo está en ese estado). */
  desde?: string;
  /** Horas de las jornadas que empezaron hoy (hora de México). */
  minutosHoy: number;
  /** Total de la semana en curso, con las reglas de Mi registro. */
  minutosSemana: number;
  /** La jornada abierta pasó `alertaJornadaHoras`. */
  jornadaVencida: boolean;
}

export interface KpisTablero {
  personas: number;
  /** En jornada ahora, sin contar jornadas vencidas (olvidadas). */
  enJornada: number;
  /** En comida ahora, sin contar jornadas vencidas. */
  enComida: number;
  fuera: number;
  /** Jornadas abiertas más de `alertaJornadaHoras` (salida olvidada). `enJornada + enComida + fuera + jornadasSinSalida = personas`. */
  jornadasSinSalida: number;
  /** Personas con una ENTRADA hoy o con una jornada vigente en curso (p. ej. turno nocturno que empezó ayer). */
  asistieronHoy: number;
  minutosHoy: number;
  minutosSemana: number;
  sobreLimite: number;
  solicitudesPendientes: number;
  /** Personas sin confirmar la semana anterior (solo si `alertaSemanaSinConfirmar`). */
  semanaAnteriorSinConfirmar: number;
}

export type TipoAlerta =
  'JORNADA_LARGA' | 'SOBRE_LIMITE' | 'SEMANA_SIN_CONFIRMAR' | 'SOLICITUD_PENDIENTE';

export interface AlertaTablero {
  id: string;
  tipo: TipoAlerta;
  personaId: string;
  nombre: string;
  mensaje: string;
  /** Instante de referencia (entrada de la jornada, creación de la solicitud…). */
  desde?: string;
}

/** `GET /api/v1/tablero`. */
export interface Tablero {
  ahora: string;
  /** Lunes de la semana en curso. */
  semana: string;
  areaId: string | null;
  limiteMinutos: number;
  alertaJornadaHoras: number;
  kpis: KpisTablero;
  personas: PersonaTablero[];
  alertas: AlertaTablero[];
}
