import { Checada } from './checada';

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
