import {
  Checada,
  CrearChecadaRequest,
  JornadaHoy,
  OrigenChecada,
  TipoChecada,
} from '../../core/models';
import { diaClaveMx } from '../../core/utils/fechas-mx';
import { PERMITIDAS, agruparJornadas, estadoTras } from '../../core/utils/horas';
import { ApiFalla } from '../api-falla';
import { enCola, encadenar } from '../checadas';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import { ipDe } from '../red';
import { vigentes } from '../registro';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

const TIPOS: TipoChecada[] = ['ENTRADA', 'INICIO_COMIDA', 'FIN_COMIDA', 'SALIDA'];

const NOMBRE: Record<TipoChecada, string> = {
  ENTRADA: 'ENTRADA',
  INICIO_COMIDA: 'INICIO DE COMIDA',
  FIN_COMIDA: 'FIN DE COMIDA',
  SALIDA: 'SALIDA',
};

/** Checadas vigentes de la persona por hora (las correcciones pueden insertarse con hora pasada). */
function ordenadas(personaId: string) {
  return vigentes(db.checadasDe(personaId));
}

/** El user-agent lo toma el servidor del request (en el mock, del navegador que hace la petición). */
export function agenteDe(ctx: ContextoPeticion): string {
  return (
    ctx.headers.get('User-Agent') ??
    (typeof navigator === 'undefined' ? 'desconocido' : navigator.userAgent)
  );
}

export function jornadaHoy(personaId: string, ahora = new Date()): JornadaHoy {
  const checadas = ordenadas(personaId);
  const estado = estadoTras(checadas.at(-1)?.tipo);
  const hoy = diaClaveMx(ahora);
  // Jornadas que empezaron hoy, la abierta aunque haya empezado antes (nocturna o sin salida) y la que
  // terminó hoy aunque haya empezado otro día.
  const jornadas = agruparJornadas(checadas, ahora).filter(
    (j) => j.dia === hoy || j.abierta || diaClaveMx(j.checadas.at(-1)!.ts) === hoy,
  );
  return {
    estado,
    permitidas: PERMITIDAS[estado],
    checadas: jornadas.flatMap((j) => j.checadas),
    minutosTrabajados: jornadas.reduce((s, j) => s + j.minutosTrabajados, 0),
    minutosComida: jornadas.reduce((s, j) => s + j.minutosComida, 0),
    ahora: ahora.toISOString(),
  };
}

function hoy(ctx: ContextoPeticion) {
  return ok(jornadaHoy(requiereSesion(ctx).id));
}

function registrar(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const tipo = (ctx.cuerpo as Partial<CrearChecadaRequest> | null)?.tipo;
  if (!tipo || !TIPOS.includes(tipo)) {
    throw new ApiFalla(422, 'VALIDACION', 'El tipo de checada no es válido.', {
      tipo: `Debe ser uno de: ${TIPOS.join(', ')}`,
    });
  }
  return registrarChecada(persona.id, tipo, 'web', agenteDe(ctx)).then((c) => creado(c));
}

/** `COMIDA` = inicio o fin de comida según el estado al momento de registrar (comando `/checar comida`). */
export type TipoSolicitado = TipoChecada | 'COMIDA';

/**
 * Registra una checada con las reglas del servidor (secuencia, hora monótona, IP, hash encadenado y bitácora) dentro
 * de la cola de la persona. La usan la web (`POST /checadas`) y el bot de Slack. 409 `SECUENCIA_INVALIDA` si no toca.
 */
export function registrarChecada(
  personaId: string,
  tipo: TipoSolicitado,
  origen: OrigenChecada,
  userAgent: string,
): Promise<Checada> {
  return enCola(personaId, () => registrarEnOrden(personaId, tipo, origen, userAgent));
}

async function registrarEnOrden(
  personaId: string,
  solicitado: TipoSolicitado,
  origen: OrigenChecada,
  userAgent: string,
): Promise<Checada> {
  const previas = ordenadas(personaId);
  const estado = estadoTras(previas.at(-1)?.tipo);
  // Se resuelve dentro de la cola: dos "comida" simultáneos no leen el mismo estado.
  const tipo: TipoChecada =
    solicitado === 'COMIDA'
      ? estado === 'en_comida'
        ? 'FIN_COMIDA'
        : 'INICIO_COMIDA'
      : solicitado;
  const permitidas = PERMITIDAS[estado];
  if (!permitidas.includes(tipo)) {
    const mensajes: Record<typeof estado, string> = {
      fuera: `No puedes registrar ${NOMBRE[tipo]} sin una ENTRADA.`,
      en_jornada: `Ya tienes una jornada abierta: registra INICIO DE COMIDA o SALIDA.`,
      en_comida: `Estás en comida: registra FIN DE COMIDA antes de ${NOMBRE[tipo]}.`,
    };
    throw new ApiFalla(409, 'SECUENCIA_INVALIDA', mensajes[estado], {
      tipo,
      estado,
      permitidas: permitidas.join(','),
    });
  }
  const cadena = db.checadasDe(personaId);
  // Hora monótona: nunca antes de la última checada, aunque el reloj retroceda.
  const ultima = previas.at(-1);
  const ts = new Date(Math.max(Date.now(), ultima ? new Date(ultima.ts).getTime() + 1 : 0));
  // Hora, IP, user-agent y hash: los asigna el servidor, nunca el cliente.
  const checada = await encadenar(
    db.nuevoId('chk'),
    {
      personaId: personaId,
      tipo,
      ts: ts.toISOString(),
      ip: ipDe(personaId),
      userAgent,
      origen,
    },
    cadena.at(-1),
  );
  db.checadas.push(checada);
  db.registrar(personaId, 'checada.registrada', 'checada', checada.id, undefined, {
    tipo,
    ts: checada.ts,
    origen: checada.origen,
  });
  return checada;
}

function verUna(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const checada = db.checadas.find((c) => c.id === ctx.params['id']);
  // Un empleado solo ve las suyas; para no revelar ids ajenos responde 404.
  if (!checada || (persona.rol !== 'admin' && checada.personaId !== persona.id)) {
    throw new ApiFalla(404, 'NO_ENCONTRADO', 'La checada no existe.');
  }
  return ok(checada);
}

export const rutasChecadas: Ruta[] = [
  { metodo: 'GET', patron: '/checadas/hoy', handler: hoy },
  { metodo: 'POST', patron: '/checadas', handler: registrar },
  { metodo: 'GET', patron: '/checadas/:id', handler: verUna },
];
