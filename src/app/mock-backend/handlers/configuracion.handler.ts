import { Configuracion, RANGOS_CONFIGURACION } from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereRol } from '../sesion';

type CampoNumerico = keyof typeof RANGOS_CONFIGURACION;
const CAMPOS_NUMERICOS = Object.keys(RANGOS_CONFIGURACION) as CampoNumerico[];

function obtener(ctx: ContextoPeticion) {
  requiereRol(ctx, 'admin');
  return ok({ ...db.configuracion });
}

/**
 * Reemplaza la configuración completa. Cada campo se valida (enteros dentro de `RANGOS_CONFIGURACION`). El tablero y
 * el registro semanal leen la configuración en cada petición, así que las alertas se recalculan de inmediato.
 */
function guardar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const datos = (ctx.cuerpo ?? {}) as Partial<Record<keyof Configuracion, unknown>>;
  const detalles: Record<string, string> = {};
  for (const campo of CAMPOS_NUMERICOS) {
    const { min, max } = RANGOS_CONFIGURACION[campo];
    const valor = datos[campo];
    if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < min || valor > max)
      detalles[campo] = `Un número entero entre ${min} y ${max}`;
  }
  if (typeof datos.alertaSemanaSinConfirmar !== 'boolean')
    detalles['alertaSemanaSinConfirmar'] = 'Debe ser verdadero o falso';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  const nueva: Configuracion = {
    limiteSemanalHoras: datos.limiteSemanalHoras as number,
    alertaJornadaHoras: datos.alertaJornadaHoras as number,
    alertaSemanaSinConfirmar: datos.alertaSemanaSinConfirmar as boolean,
    retencionAnios: datos.retencionAnios as number,
  };
  const anterior = db.configuracion;
  const antes: Record<string, unknown> = {};
  const despues: Record<string, unknown> = {};
  for (const campo of Object.keys(nueva) as (keyof Configuracion)[]) {
    if (anterior[campo] !== nueva[campo]) {
      antes[campo] = anterior[campo];
      despues[campo] = nueva[campo];
    }
  }
  Object.assign(anterior, nueva);
  if (Object.keys(despues).length) {
    db.registrar(actor.id, 'configuracion.actualizada', 'configuracion', null, antes, despues);
  }
  return ok({ ...anterior });
}

export const rutasConfiguracion: Ruta[] = [
  { metodo: 'GET', patron: '/configuracion', handler: obtener },
  { metodo: 'PUT', patron: '/configuracion', handler: guardar },
];
