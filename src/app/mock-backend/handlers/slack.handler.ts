import { EstadoJornada, RespuestaSlack, TipoChecada } from '../../core/models';
import { horaMx } from '../../core/utils/fechas-mx';
import { estadoTras, formatoHoras } from '../../core/utils/horas';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import { vigentes } from '../registro';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';
import { TipoSolicitado, agenteDe, jornadaHoy, registrarChecada } from './checadas.handler';

const AYUDA =
  'Comandos: /checar entrada · /checar comida (inicio o fin, según tu estado) · /checar salida · /checar estado';

const ESTADO: Record<EstadoJornada, string> = {
  fuera: 'fuera de jornada',
  en_jornada: 'en jornada',
  en_comida: 'en comida',
};

const HECHO: Record<TipoChecada, string> = {
  ENTRADA: 'Entrada registrada',
  INICIO_COMIDA: 'Inicio de comida registrado',
  FIN_COMIDA: 'Fin de comida registrado',
  SALIDA: 'Salida registrada',
};

function respuesta(
  tipo: RespuestaSlack['tipo'],
  texto: string,
  estado: EstadoJornada,
  extra: Partial<RespuestaSlack> = {},
): RespuestaSlack {
  return { tipo, texto, estado, ts: new Date().toISOString(), ...extra };
}

/**
 * Comando `/checar` del bot de Slack. Responde siempre 200 con un mensaje efímero (así lo espera Slack); los errores
 * de comando o de secuencia van en `tipo: 'error'`. Registra con `origen: 'slack'` y las mismas reglas que la web
 * (hora, IP y hash del servidor; secuencia válida). En la Fase 2 lo llama la app de Slack con la firma verificada y el
 * usuario de Slack vinculado a la persona; en el mock la sesión hace de ese vínculo.
 */
async function comando(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const crudo = (ctx.cuerpo as { texto?: unknown } | null)?.texto;
  if (typeof crudo !== 'string' || !crudo.trim() || crudo.length > 200) {
    throw new ApiFalla(422, 'VALIDACION', 'Escribe un comando.', {
      texto: 'De 1 a 200 caracteres',
    });
  }
  const [cmd, arg = '', ...resto] = crudo.trim().toLowerCase().split(/\s+/);
  const estado = estadoTras(vigentes(db.checadasDe(persona.id)).at(-1)?.tipo);
  if (cmd !== '/checar' || resto.length) {
    return ok(respuesta('error', `No conozco ese comando. ${AYUDA}`, estado));
  }
  if (arg === 'estado' || arg === '') {
    const hoy = jornadaHoy(persona.id);
    const ultima = hoy.checadas.at(-1);
    const texto =
      `Estás ${ESTADO[hoy.estado]}. Hoy llevas ${formatoHoras(hoy.minutosTrabajados)}` +
      (ultima ? ` · última checada a las ${horaMx(ultima.ts)}.` : '.') +
      (arg === '' ? `\n${AYUDA}` : '');
    return ok(respuesta('info', texto, hoy.estado));
  }
  const tipos: Record<string, TipoSolicitado> = {
    entrada: 'ENTRADA',
    salida: 'SALIDA',
    comida: 'COMIDA',
  };
  const tipo = Object.hasOwn(tipos, arg) ? tipos[arg] : undefined;
  if (!tipo) {
    return ok(respuesta('error', `"${arg}" no es una opción de /checar. ${AYUDA}`, estado));
  }
  try {
    const checada = await registrarChecada(persona.id, tipo, 'slack', agenteDe(ctx));
    const hoy = jornadaHoy(persona.id);
    return ok(
      respuesta(
        'ok',
        `${HECHO[checada.tipo]} a las ${horaMx(checada.ts)}. Hoy llevas ${formatoHoras(hoy.minutosTrabajados)}.`,
        hoy.estado,
        { checada },
      ),
    );
  } catch (e) {
    // Secuencia inválida: el bot lo explica en lugar de fallar.
    if (e instanceof ApiFalla && e.status === 409) {
      return ok(respuesta('error', e.cuerpo.mensaje, jornadaHoy(persona.id).estado));
    }
    throw e;
  }
}

export const rutasSlack: Ruta[] = [{ metodo: 'POST', patron: '/slack/comandos', handler: comando }];
