export type EntidadBitacora =
  | 'sesion'
  | 'persona'
  | 'invitacion'
  | 'checada'
  | 'solicitud'
  | 'confirmacionSemana'
  | 'area'
  | 'configuracion';

/** Registro de auditoría. `antes`/`despues` guardan el estado relevante del cambio. */
export interface Bitacora {
  id: string;
  ts: string;
  actorId: string | null;
  accion: string;
  entidad: EntidadBitacora;
  entidadId: string | null;
  antes?: Record<string, unknown>;
  despues?: Record<string, unknown>;
}
