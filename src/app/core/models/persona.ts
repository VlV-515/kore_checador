export type Rol = 'empleado' | 'admin';
export type EstadoPersona = 'invitado' | 'activo' | 'baja';

/** Usuario propio del checador (no usa la cuenta Kore). */
export interface Persona {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  areaId: string;
  estado: EstadoPersona;
  creadaEn: string;
  /** Fecha en que activó su cuenta y aceptó el aviso de privacidad y el acuerdo de registro. */
  activadaEn?: string;
  avisoAceptadoEn?: string;
  acuerdoAceptadoEn?: string;
  bajaEn?: string;
}

/** Resumen de la invitación vigente de una persona `invitado`. */
export interface InvitacionResumen {
  id: string;
  estado: 'pendiente' | 'vencida';
  creadaEn: string;
  expiraEn: string;
}

/** Persona en la administración: incluye su invitación si aún no activa la cuenta. */
export interface PersonaAdmin extends Persona {
  invitacion?: InvitacionResumen;
}

/** `POST /personas`: invita a una persona (crea la invitación y envía el correo). */
export interface InvitarPersonaRequest {
  nombre: string;
  correo: string;
  rol: Rol;
  areaId: string;
}

/** `PATCH /personas/:id`. */
export interface ActualizarPersonaRequest {
  rol?: Rol;
  areaId?: string;
}
