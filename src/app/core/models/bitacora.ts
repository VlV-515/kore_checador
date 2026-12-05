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

/** Entrada de la bitácora como la devuelve `GET /bitacora` (con el nombre del actor resuelto). */
export interface BitacoraEntrada extends Bitacora {
  /** Nombre de quien hizo el cambio; `null` si fue el sistema o una acción sin sesión. */
  actorNombre: string | null;
}

/** Por qué una checada rompe la cadena: su `hashPrev` no apunta a la anterior o su `hash` no corresponde a sus datos. */
export type MotivoRotura = 'enlace' | 'hash';

/** Primera checada rota de la cadena de una persona. */
export interface ChecadaRota {
  personaId: string;
  nombre: string;
  checadaId: string;
  ts: string;
  /** Posición en la cadena de la persona (1 = la primera). */
  posicion: number;
  motivo: MotivoRotura;
}

/** Resultado de `POST /bitacora/verificacion`. */
export interface VerificacionIntegridad {
  verificadaEn: string;
  ok: boolean;
  personas: number;
  checadas: number;
  /** Una entrada por persona con la cadena rota (su primera checada rota). */
  rotas: ChecadaRota[];
}

/** Resultado de `POST /demo/checadas/alterar` (solo demo): qué checada se modificó sin pasar por la API. */
export interface AlteracionDemo {
  checadaId: string;
  personaId: string;
  nombre: string;
  tsAntes: string;
  tsDespues: string;
}
