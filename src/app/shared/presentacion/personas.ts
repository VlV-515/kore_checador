import { EstadoPersona, Rol } from '../../core/models';
import { KBadgeTono } from '../k-components';

export const ROL_PERSONA: Record<Rol, string> = { empleado: 'Empleado', admin: 'Administración' };

export const ESTADO_PERSONA: Record<EstadoPersona, { label: string; tono: KBadgeTono }> = {
  invitado: { label: 'Invitada/o', tono: 'accent' },
  activo: { label: 'Activa/o', tono: 'success' },
  baja: { label: 'Baja', tono: 'neutral' },
};
