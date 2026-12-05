import { CorreoSimulado } from '../core/models';
import { fechaHoraMx } from '../core/utils/fechas-mx';

/** Plantillas de los correos simulados (en la Fase 2 los envía el servidor). */
export function correoInvitacion(datos: {
  id: string;
  nombre: string;
  para: string;
  areaNombre: string;
  token: string;
  enviadoEn: string;
  expiraEn: string;
}): CorreoSimulado {
  return {
    id: datos.id,
    tipo: 'invitacion',
    para: datos.para,
    asunto: 'Te invitaron a Kore Checador',
    cuerpo:
      `Hola, ${datos.nombre}. Te dieron de alta en Kore Checador (área ${datos.areaNombre}) para ` +
      `registrar tu jornada. Activa tu cuenta, crea tu contraseña y acepta el aviso de privacidad. ` +
      `El enlace es de un solo uso y vence el ${fechaHoraMx(datos.expiraEn)}.`,
    enlace: `/activar/${datos.token}`,
    enviadoEn: datos.enviadoEn,
  };
}

export function correoRecuperacion(datos: {
  id: string;
  nombre: string;
  para: string;
  token: string;
  enviadoEn: string;
  expiraEn: string;
}): CorreoSimulado {
  return {
    id: datos.id,
    tipo: 'recuperacion',
    para: datos.para,
    asunto: 'Restablece tu contraseña de Kore Checador',
    cuerpo:
      `Hola, ${datos.nombre}. Recibimos una solicitud para restablecer tu contraseña. ` +
      `El enlace es de un solo uso y vence el ${fechaHoraMx(datos.expiraEn)}. ` +
      `Si no fuiste tú, ignora este correo.`,
    enlace: `/restablecer/${datos.token}`,
    enviadoEn: datos.enviadoEn,
  };
}
