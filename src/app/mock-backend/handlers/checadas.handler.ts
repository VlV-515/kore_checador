import { CrearChecadaRequest, JornadaHoy, TipoChecada } from '../../core/models';
import { diaClaveMx } from '../../core/utils/fechas-mx';
import { PERMITIDAS, agruparJornadas, estadoTras } from '../../core/utils/horas';
import { ApiFalla } from '../api-falla';
import { encadenar } from '../checadas';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import { ipDe } from '../red';
import type { Ruta } from '../router';
import { requiereSesion } from '../sesion';

const TIPOS: TipoChecada[] = ['ENTRADA', 'INICIO_COMIDA', 'FIN_COMIDA', 'SALIDA'];

const NOMBRE: Record<TipoChecada, string> = {
  ENTRADA: 'ENTRADA',
  INICIO_COMIDA: 'INICIO DE COMIDA',
  FIN_COMIDA: 'FIN DE COMIDA',
  SALIDA: 'SALIDA',
};

/** Última checada de la persona por hora (las correcciones pueden insertarse con hora pasada). */
function ordenadas(personaId: string) {
  return [...db.checadasDe(personaId)].sort((a, b) => a.ts.localeCompare(b.ts));
}

/** El user-agent lo toma el servidor del request (en el mock, del navegador que hace la petición). */
function agenteDe(ctx: ContextoPeticion): string {
  return (
    ctx.headers.get('User-Agent') ??
    (typeof navigator === 'undefined' ? 'desconocido' : navigator.userAgent)
  );
}

function jornadaHoy(personaId: string, ahora = new Date()): JornadaHoy {
  const checadas = ordenadas(personaId);
  const estado = estadoTras(checadas.at(-1)?.tipo);
  const hoy = diaClaveMx(ahora);
  // Jornadas que empezaron hoy, más la abierta aunque haya empezado antes (nocturna o sin salida).
  const jornadas = agruparJornadas(checadas, ahora).filter((j) => j.dia === hoy || j.abierta);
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

async function registrar(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const tipo = (ctx.cuerpo as Partial<CrearChecadaRequest> | null)?.tipo;
  if (!tipo || !TIPOS.includes(tipo)) {
    throw new ApiFalla(422, 'VALIDACION', 'El tipo de checada no es válido.', {
      tipo: `Debe ser uno de: ${TIPOS.join(', ')}`,
    });
  }
  const estado = estadoTras(ordenadas(persona.id).at(-1)?.tipo);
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
  const cadena = db.checadasDe(persona.id);
  // Hora, IP, user-agent y hash: los asigna el servidor, nunca el cliente.
  const checada = await encadenar(
    db.nuevoId('chk'),
    {
      personaId: persona.id,
      tipo,
      ts: new Date().toISOString(),
      ip: ipDe(persona.id),
      userAgent: agenteDe(ctx),
      origen: 'web',
    },
    cadena.at(-1),
  );
  db.checadas.push(checada);
  db.registrar(persona.id, 'checada.registrada', 'checada', checada.id, undefined, {
    tipo,
    ts: checada.ts,
    origen: checada.origen,
  });
  return creado(checada);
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
