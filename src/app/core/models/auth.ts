import { Persona } from './persona';

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

/** `POST /auth/login` y `POST /auth/activar`. */
export interface SesionResponse {
  token: string;
  persona: Persona;
}

/** `GET /auth/invitaciones/:token` (público): datos para la pantalla de activación. */
export interface InvitacionPublica {
  nombre: string;
  correo: string;
  areaNombre: string;
  expiraEn: string;
}

export interface ActivarRequest {
  token: string;
  contrasena: string;
  aceptaAviso: boolean;
  aceptaAcuerdo: boolean;
}

export interface RecuperarRequest {
  correo: string;
}

export interface RestablecerRequest {
  token: string;
  contrasena: string;
}
