import { TipoAlerta } from '../../core/models';
import { KBadgeTono, KIconName } from '../k-components';

/** Cómo se presenta cada tipo de alerta del tablero. */
export const TIPO_ALERTA: Record<TipoAlerta, { label: string; icon: KIconName; tono: KBadgeTono }> =
  {
    JORNADA_LARGA: { label: 'Jornada sin salida', icon: 'alert-triangle', tono: 'danger' },
    SOBRE_LIMITE: { label: 'Sobre el límite', icon: 'activity', tono: 'warning' },
    SOLICITUD_PENDIENTE: { label: 'Solicitud pendiente', icon: 'inbox', tono: 'accent' },
    SEMANA_SIN_CONFIRMAR: { label: 'Semana sin confirmar', icon: 'calendar', tono: 'neutral' },
  };
