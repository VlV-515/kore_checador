/**
 * Configuración de producción (GitHub Pages).
 * Fase 1: demo 100 % front con backend simulado.
 * Fase 2: `useMock: false`, `demo: false` y `apiUrl` apuntando al back Go.
 */
export const environment = {
  production: true,
  /** Origen del backend. Vacío = mismo origen (el mock atrapa `/api/v1/**`). */
  apiUrl: '',
  /** Registra el interceptor del backend simulado. */
  useMock: true,
  /** Muestra la barra y utilidades de demo (bandeja de correo, Slack simulado). */
  demo: true,
};
