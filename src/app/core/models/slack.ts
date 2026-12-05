import { Checada, EstadoJornada } from './checada';

/** Comando escrito en el chat (`/checar entrada|salida|comida|estado`). */
export interface ComandoSlackRequest {
  texto: string;
}

/** `ok`: se registró; `info`: consulta sin cambios; `error`: comando inválido o fuera de secuencia. */
export type TipoRespuestaSlack = 'ok' | 'info' | 'error';

/** Respuesta del bot (efímera: solo la ve quien escribió el comando). */
export interface RespuestaSlack {
  tipo: TipoRespuestaSlack;
  texto: string;
  ts: string;
  estado: EstadoJornada;
  /** Checada creada con `origen: 'slack'` (solo si `tipo` es `ok`). */
  checada?: Checada;
}
