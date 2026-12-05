export type TipoChecada = 'ENTRADA' | 'INICIO_COMIDA' | 'FIN_COMIDA' | 'SALIDA';
export type OrigenChecada = 'web' | 'slack';

/** Estado de la jornada de una persona según su última checada. */
export type EstadoJornada = 'fuera' | 'en_jornada' | 'en_comida';

/**
 * Registro append-only: nunca se edita ni se borra. La hora, IP, user-agent y hash los asigna el servidor.
 * `hash = SHA-256(JSON canónico { personaId, tipo, ts, ip, userAgent, origen, corrigeA, hashPrev })`.
 */
export interface Checada {
  id: string;
  personaId: string;
  tipo: TipoChecada;
  ts: string;
  ip: string;
  userAgent: string;
  origen: OrigenChecada;
  hash: string;
  hashPrev: string;
  /** Id de la checada que corrige (solo las creadas al aprobar una solicitud). */
  corrigeA?: string;
}

export interface CrearChecadaRequest {
  tipo: TipoChecada;
}

/** Estado de hoy para la pantalla Checar. */
export interface JornadaHoy {
  estado: EstadoJornada;
  /** Tipos que el servidor aceptaría ahora. */
  permitidas: TipoChecada[];
  /** Checadas de la jornada en curso o de las jornadas que empezaron hoy (hora de México), en orden. */
  checadas: Checada[];
  minutosTrabajados: number;
  minutosComida: number;
  /** Hora del servidor al responder. */
  ahora: string;
}
