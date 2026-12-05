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
