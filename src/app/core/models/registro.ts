import { Checada } from './checada';
import { EstadoPersona } from './persona';
import { Solicitud } from './solicitud';

/** Confirmación del empleado de una semana cerrada (lunes a domingo). Respalda la prueba plena del registro. */
export interface ConfirmacionSemana {
  id: string;
  personaId: string;
  /** Lunes de la semana (`YYYY-MM-DD`, calendario de México). */
  semana: string;
  confirmadaEn: string;
  minutosTotales: number;
}

export interface DiaRegistro {
  /** `YYYY-MM-DD` (México). */
  fecha: string;
  /** Checadas vigentes del día (las corregidas se reemplazan por su corrección). */
  checadas: Checada[];
  minutosTrabajados: number;
  minutosComida: number;
  /** Alguna jornada del día quedó sin SALIDA. */
  incompleta: boolean;
  /** La jornada sigue abierta. */
  abierta: boolean;
  /**
   * Sigue abierta tras más horas que `alertaJornadaHoras`: se asume olvidada y no suma horas hasta que se registre la
   * salida o se apruebe una corrección.
   */
  abiertaVencida: boolean;
}

export type MotivoNoConfirmable =
  'SEMANA_EN_CURSO' | 'JORNADA_ABIERTA' | 'SOLICITUDES_PENDIENTES' | 'YA_CONFIRMADA';

export interface SemanaRegistro {
  /** Lunes de la semana. */
  semana: string;
  dias: DiaRegistro[];
  minutosTotales: number;
  limiteMinutos: number;
  /** El domingo ya terminó (hora de México). */
  cerrada: boolean;
  confirmacion: ConfirmacionSemana | null;
  solicitudesPendientes: number;
  puedeConfirmar: boolean;
  motivoNoConfirmable?: MotivoNoConfirmable;
}

/** Checada en la consulta de registros: incluye las reemplazadas, marcadas, para ver la corrección vinculada. */
export interface ChecadaRegistro extends Checada {
  /** Id de la checada que la reemplazó (aprobación de una solicitud). Ya no cuenta en las horas. */
  corregidaPor?: string;
  /** Solicitud aprobada que creó esta checada (corrección o checada faltante). */
  solicitudId?: string;
}

/** Semana (lunes) que toca el periodo y su confirmación, si existe. */
export interface SemanaPeriodo {
  semana: string;
  confirmadaEn?: string;
  /** Horas que la persona confirmó (foto al confirmar; una corrección posterior no la cambia). */
  minutosConfirmados?: number;
  /** Horas de la semana hoy (solo si está confirmada): si difieren de `minutosConfirmados`, hubo una corrección después. */
  minutosActuales?: number;
}

export interface RegistroPersona {
  personaId: string;
  nombre: string;
  correo: string;
  areaId: string;
  areaNombre: string;
  estado: EstadoPersona;
  minutosTotales: number;
  /** Todos los días del periodo (con o sin checadas). */
  dias: DiaRegistro[];
  /** Checadas del periodo por hora, incluidas las reemplazadas. */
  checadas: ChecadaRegistro[];
  semanas: SemanaPeriodo[];
  /** Solicitudes cuya hora propuesta cae en el periodo, en cualquier estado. */
  solicitudes: Solicitud[];
}

/** `GET /registros`: horas y checadas por persona en un periodo (fechas de México). */
export interface RegistrosPeriodo {
  desde: string;
  hasta: string;
  generadoEn: string;
  personas: RegistroPersona[];
}
