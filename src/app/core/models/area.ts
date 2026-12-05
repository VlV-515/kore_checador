/** Área de trabajo (SCM, WMS, ERP, POS…). */
export interface Area {
  id: string;
  clave: string;
  nombre: string;
  activa: boolean;
  /** Personas activas o invitadas en el área (solo en respuestas al admin). */
  personas?: number;
}

/** `POST /areas`. */
export interface CrearAreaRequest {
  clave: string;
  nombre: string;
}

/** `PATCH /areas/:id`. */
export interface ActualizarAreaRequest {
  nombre?: string;
  activa?: boolean;
}
