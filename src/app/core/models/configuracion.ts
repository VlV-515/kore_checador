/** Parámetros del checador (editables por admin en la Entrega 7). */
export interface Configuracion {
  /** Límite semanal de horas (46 h a partir de 2027). */
  limiteSemanalHoras: number;
  /** Alerta de jornada abierta a partir de estas horas. */
  alertaJornadaHoras: number;
  /** Alertar si la semana anterior no está confirmada. */
  alertaSemanaSinConfirmar: boolean;
  /** Años que se conserva el registro (art. 804 LFT: el último año y uno más). */
  retencionAnios: number;
}

/** Rangos válidos de la configuración (los valida el servidor). */
export const RANGOS_CONFIGURACION = {
  limiteSemanalHoras: { min: 1, max: 48 },
  alertaJornadaHoras: { min: 1, max: 24 },
  retencionAnios: { min: 2, max: 10 },
} as const;
