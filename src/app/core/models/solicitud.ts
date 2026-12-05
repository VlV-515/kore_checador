import { TipoChecada } from './checada';

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

/**
 * Corrección propuesta por el empleado. Nunca modifica la checada original: al aprobarla se crea una checada
 * nueva (con `corrigeA` si corrige una existente).
 */
export interface Solicitud {
  id: string;
  personaId: string;
  tipo: TipoChecada;
  /** Fecha y hora propuestas (UTC). */
  ts: string;
  motivo: string;
  estado: EstadoSolicitud;
  creadaEn: string;
  /** Checada que se corrige (opcional: puede ser una checada faltante). */
  checadaId?: string;
  resueltaEn?: string;
  resueltaPor?: string;
  /** Comentario del admin (obligatorio al rechazar). */
  comentario?: string;
  /** Checada creada al aprobar. */
  checadaCreadaId?: string;
}

export interface CrearSolicitudRequest {
  tipo: TipoChecada;
  ts: string;
  motivo: string;
  checadaId?: string;
}

/** `POST /solicitudes/:id/aprobar` (comentario opcional) y `/rechazar` (comentario obligatorio). */
export interface ResolverSolicitudRequest {
  comentario?: string;
}
