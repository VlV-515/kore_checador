import { Rol } from './persona';

export type EstadoInvitacion = 'pendiente' | 'usada' | 'vencida' | 'cancelada';

/** Invitación de un solo uso (vigencia 72 h). El token solo viaja en el correo. */
export interface Invitacion {
  id: string;
  personaId: string;
  nombre: string;
  correo: string;
  areaId: string;
  rol: Rol;
  estado: EstadoInvitacion;
  creadaEn: string;
  expiraEn: string;
  usadaEn?: string;
  canceladaEn?: string;
}
