import { EntidadBitacora } from '../../core/models';
import { KBadgeTono, KIconName } from '../k-components';

/** Etiqueta de cada entidad de la bitácora (filtro y tabla). */
export const ENTIDAD_BITACORA: Record<EntidadBitacora, { label: string; icon: KIconName }> = {
  sesion: { label: 'Sesión', icon: 'log-in' },
  persona: { label: 'Persona', icon: 'user' },
  invitacion: { label: 'Invitación', icon: 'mail' },
  checada: { label: 'Checada', icon: 'clock' },
  solicitud: { label: 'Solicitud', icon: 'inbox' },
  confirmacionSemana: { label: 'Confirmación semanal', icon: 'shield-check' },
  area: { label: 'Área', icon: 'grid' },
  configuracion: { label: 'Configuración', icon: 'sliders' },
};

/** Texto y tono de cada acción conocida; una acción nueva se muestra con su clave tal cual. */
export const ACCION_BITACORA: Record<string, { label: string; tono: KBadgeTono }> = {
  login: { label: 'Inició sesión', tono: 'neutral' },
  'login.fallido': { label: 'Intento de acceso fallido', tono: 'warning' },
  logout: { label: 'Cerró sesión', tono: 'neutral' },
  'recuperacion.solicitada': { label: 'Pidió recuperar contraseña', tono: 'neutral' },
  'contrasena.restablecida': { label: 'Restableció su contraseña', tono: 'info' },
  'invitacion.creada': { label: 'Invitación enviada', tono: 'info' },
  'invitacion.reenviada': { label: 'Invitación reenviada', tono: 'info' },
  'invitacion.cancelada': { label: 'Invitación cancelada', tono: 'warning' },
  'invitacion.aceptada': { label: 'Invitación aceptada', tono: 'success' },
  'persona.activada': { label: 'Cuenta activada', tono: 'success' },
  'persona.actualizada': { label: 'Persona actualizada', tono: 'info' },
  'persona.reinvitada': { label: 'Persona invitada de nuevo', tono: 'info' },
  'persona.baja': { label: 'Baja', tono: 'danger' },
  'checada.registrada': { label: 'Checada registrada', tono: 'neutral' },
  'checada.corregida': { label: 'Checada corregida', tono: 'special' },
  'solicitud.creada': { label: 'Solicitud enviada', tono: 'info' },
  'solicitud.aprobada': { label: 'Solicitud aprobada', tono: 'success' },
  'solicitud.rechazada': { label: 'Solicitud rechazada', tono: 'danger' },
  'semana.confirmada': { label: 'Semana confirmada', tono: 'success' },
  'area.creada': { label: 'Área creada', tono: 'info' },
  'area.actualizada': { label: 'Área actualizada', tono: 'info' },
  'configuracion.actualizada': { label: 'Configuración cambiada', tono: 'warning' },
  'integridad.verificada': { label: 'Integridad verificada', tono: 'special' },
};

/** Nombre legible de los campos que aparecen en `antes`/`despues`. */
export const CAMPO_BITACORA: Record<string, string> = {
  estado: 'Estado',
  rol: 'Rol',
  areaId: 'Área',
  nombre: 'Nombre',
  correo: 'Correo',
  tipo: 'Tipo',
  ts: 'Hora',
  origen: 'Origen',
  comentario: 'Comentario',
  semana: 'Semana',
  minutosTotales: 'Horas',
  activa: 'Activa',
  clave: 'Clave',
  limiteSemanalHoras: 'Límite semanal',
  alertaJornadaHoras: 'Alerta de jornada',
  alertaSemanaSinConfirmar: 'Alerta de semana sin confirmar',
  retencionAnios: 'Retención',
  ok: 'Resultado',
  checadas: 'Checadas',
  personas: 'Personas',
  rotas: 'Rotas',
  corrigeA: 'Corrige a',
  checadaId: 'Checada',
  checadaCreadaId: 'Checada creada',
  solicitudId: 'Solicitud',
  personaId: 'Persona',
};
