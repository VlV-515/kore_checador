export type TipoCorreo = 'invitacion' | 'recuperacion';

/**
 * Correo simulado (solo demo): en la Fase 2 el servidor envía correos reales y este recurso no existe.
 */
export interface CorreoSimulado {
  id: string;
  tipo: TipoCorreo;
  para: string;
  asunto: string;
  cuerpo: string;
  /** Ruta de la app a la que lleva el botón del correo (`/activar/…`, `/restablecer/…`). */
  enlace: string;
  enviadoEn: string;
}
