import { EstadoJornada, EstadoSolicitud, OrigenChecada, TipoChecada } from '../../core/models';
import { KBadgeTono, KButtonColor, KIconName } from '../k-components';

/** Cómo se presenta cada tipo de checada en toda la UI. */
export const TIPO_CHECADA: Record<
  TipoChecada,
  {
    label: string;
    accion: string;
    pasado: string;
    icon: KIconName;
    tono: KBadgeTono;
    boton: KButtonColor;
  }
> = {
  ENTRADA: {
    label: 'Entrada',
    accion: 'Registrar entrada',
    pasado: 'Entrada registrada',
    icon: 'log-in',
    tono: 'success',
    boton: 'green',
  },
  INICIO_COMIDA: {
    label: 'Inicio de comida',
    accion: 'Iniciar comida',
    pasado: 'Comida iniciada',
    icon: 'coffee',
    tono: 'special',
    boton: 'purple',
  },
  FIN_COMIDA: {
    label: 'Fin de comida',
    accion: 'Terminar comida',
    pasado: 'Comida terminada',
    icon: 'coffee',
    tono: 'special',
    boton: 'purple',
  },
  SALIDA: {
    label: 'Salida',
    accion: 'Registrar salida',
    pasado: 'Salida registrada',
    icon: 'log-out',
    tono: 'danger',
    boton: 'warn',
  },
};

export const ESTADO_JORNADA: Record<EstadoJornada, { label: string; tono: KBadgeTono }> = {
  fuera: { label: 'Fuera de jornada', tono: 'neutral' },
  en_jornada: { label: 'En jornada', tono: 'info' },
  en_comida: { label: 'En comida', tono: 'special' },
};

export const ORIGEN_CHECADA: Record<OrigenChecada, string> = { web: 'Web', slack: 'Slack' };

export const ESTADO_SOLICITUD: Record<
  EstadoSolicitud,
  { label: string; tono: KBadgeTono; icon: KIconName }
> = {
  pendiente: { label: 'Pendiente', tono: 'accent', icon: 'clock' },
  aprobada: { label: 'Aprobada', tono: 'success', icon: 'check' },
  rechazada: { label: 'Rechazada', tono: 'danger', icon: 'x' },
};
