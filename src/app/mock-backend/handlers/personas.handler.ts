import {
  ActualizarPersonaRequest,
  EstadoPersona,
  InvitarPersonaRequest,
  PersonaAdmin,
  Rol,
} from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, creado, ok, sinContenido } from '../contexto';
import { correoInvitacion } from '../correos';
import { PersonaDb, aPersona, db } from '../mock-db';
import { tokenAleatorio } from '../prng';
import type { Ruta } from '../router';
import { requiereRol } from '../sesion';
import { paginar } from './solicitudes.handler';

const VIGENCIA_INVITACION_MS = 72 * 3_600_000;
const ROLES: Rol[] = ['empleado', 'admin'];
const ESTADOS: EstadoPersona[] = ['invitado', 'activo', 'baja'];
const ORDENES = ['nombre', 'area', 'creadaEn'] as const;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sin acentos ni mayúsculas, para buscar. */
function normal(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

/** Persona con su invitación vigente (si es `invitado`). */
export function aPersonaAdmin(p: PersonaDb, ahora = Date.now()): PersonaAdmin {
  const base: PersonaAdmin = aPersona(p);
  if (p.estado !== 'invitado') return base;
  const invitacion = db.invitaciones
    .filter((i) => i.personaId === p.id && i.estado !== 'cancelada' && i.estado !== 'usada')
    .at(-1);
  if (!invitacion) return base;
  return {
    ...base,
    invitacion: {
      id: invitacion.id,
      estado: new Date(invitacion.expiraEn).getTime() < ahora ? 'vencida' : 'pendiente',
      creadaEn: invitacion.creadaEn,
      expiraEn: invitacion.expiraEn,
    },
  };
}

function personaDe(ctx: ContextoPeticion): PersonaDb {
  const persona = db.personas.find((p) => p.id === ctx.params['id']);
  if (!persona) throw new ApiFalla(404, 'NO_ENCONTRADO', 'La persona no existe.');
  return persona;
}

function areaActiva(areaId: string): boolean {
  return db.areas.some((a) => a.id === areaId && a.activa);
}

/** Crea (o renueva) la invitación de un solo uso: deja sin efecto los enlaces anteriores y envía el correo. */
function emitirInvitacion(persona: PersonaDb, ahora = new Date()): { id: string } {
  const t = ahora.getTime();
  for (const token of db.tokens) {
    if (token.personaId === persona.id && token.tipo === 'invitacion' && !token.usadoEn) {
      token.reemplazadoEn ??= ahora.toISOString();
    }
  }
  for (const previa of db.invitaciones) {
    if (previa.personaId === persona.id && previa.estado === 'pendiente') previa.estado = 'vencida';
  }
  const invitacion = {
    id: db.nuevoId('inv'),
    personaId: persona.id,
    nombre: persona.nombre,
    correo: persona.correo,
    areaId: persona.areaId,
    rol: persona.rol,
    estado: 'pendiente' as const,
    creadaEn: ahora.toISOString(),
    expiraEn: new Date(t + VIGENCIA_INVITACION_MS).toISOString(),
  };
  const token = tokenAleatorio();
  db.invitaciones.push(invitacion);
  db.tokens.push({
    token,
    tipo: 'invitacion',
    personaId: persona.id,
    invitacionId: invitacion.id,
    creadoEn: invitacion.creadaEn,
    expiraEn: invitacion.expiraEn,
  });
  db.correos.push(
    correoInvitacion({
      id: db.nuevoId('cor'),
      nombre: persona.nombre,
      para: persona.correo,
      areaNombre: db.areas.find((a) => a.id === persona.areaId)?.nombre ?? '',
      token,
      enviadoEn: invitacion.creadaEn,
      expiraEn: invitacion.expiraEn,
    }),
  );
  return invitacion;
}

function listar(ctx: ContextoPeticion) {
  requiereRol(ctx, 'admin');
  const q = ctx.query;
  const busqueda = normal(q.get('busqueda') ?? '').trim();
  const areaId = q.get('areaId');
  const rol = q.get('rol') as Rol | null;
  const estado = q.get('estado') as EstadoPersona | null;
  const ordenParam = q.get('orden') ?? 'nombre';
  const descendente = ordenParam.startsWith('-');
  const orden = ordenParam.replace(/^-/, '') as (typeof ORDENES)[number];
  const detalles: Record<string, string> = {};
  if (areaId && !db.areas.some((a) => a.id === areaId)) detalles['areaId'] = 'El área no existe';
  if (rol && !ROLES.includes(rol)) detalles['rol'] = 'Usa empleado o admin';
  if (estado && !ESTADOS.includes(estado)) detalles['estado'] = 'Usa invitado, activo o baja';
  if (!ORDENES.includes(orden))
    detalles['orden'] = 'Usa nombre, area o creadaEn (con - para descendente)';
  if (Object.keys(detalles).length)
    throw new ApiFalla(422, 'VALIDACION', 'Filtro no válido.', detalles);

  const nombreArea = (id: string) => db.areas.find((a) => a.id === id)?.nombre ?? '';
  const llave = (p: PersonaDb) =>
    orden === 'area' ? nombreArea(p.areaId) : orden === 'creadaEn' ? p.creadaEn : p.nombre;
  const items = db.personas
    .filter(
      (p) =>
        (!busqueda || normal(`${p.nombre} ${p.correo}`).includes(busqueda)) &&
        (!areaId || p.areaId === areaId) &&
        (!rol || p.rol === rol) &&
        (!estado || p.estado === estado),
    )
    .sort(
      (a, b) =>
        (llave(a).localeCompare(llave(b), 'es') || a.nombre.localeCompare(b.nombre, 'es')) *
        (descendente ? -1 : 1),
    )
    .map((p) => aPersonaAdmin(p));
  return ok(paginar(items, ctx));
}

function invitar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const datos = (ctx.cuerpo ?? {}) as Partial<InvitarPersonaRequest>;
  const nombre = texto(datos.nombre);
  const correo = texto(datos.correo).toLowerCase();
  const detalles: Record<string, string> = {};
  if (nombre.length < 3 || nombre.length > 120)
    detalles['nombre'] = 'Escribe el nombre completo (3 a 120 caracteres)';
  if (!CORREO.test(correo)) detalles['correo'] = 'Ingresa un correo válido';
  if (!datos.rol || !ROLES.includes(datos.rol)) detalles['rol'] = 'Elige un rol';
  if (!datos.areaId || !areaActiva(datos.areaId)) detalles['areaId'] = 'Elige un área activa';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  const existente = db.personas.find((p) => p.correo.toLowerCase() === correo);
  // Solo se puede reutilizar el correo de una invitación cancelada (nunca activó su cuenta).
  if (existente && !(existente.estado === 'baja' && !existente.activadaEn)) {
    throw new ApiFalla(409, 'CORREO_DUPLICADO', 'Ya existe una persona con ese correo.', {
      correo:
        existente.estado === 'baja'
          ? 'Ese correo pertenece a una persona dada de baja'
          : 'Ya existe una persona con ese correo',
    });
  }
  const ahora = new Date();
  let persona: PersonaDb;
  if (existente) {
    const antes = {
      estado: existente.estado,
      nombre: existente.nombre,
      rol: existente.rol,
      areaId: existente.areaId,
    };
    Object.assign(existente, {
      nombre,
      rol: datos.rol,
      areaId: datos.areaId,
      estado: 'invitado',
      creadaEn: ahora.toISOString(),
    });
    delete existente.bajaEn;
    persona = existente;
    db.registrar(actor.id, 'persona.reinvitada', 'persona', persona.id, antes, {
      estado: 'invitado',
      nombre,
      rol: persona.rol,
      areaId: persona.areaId,
    });
  } else {
    persona = {
      id: db.nuevoId('per'),
      nombre,
      correo,
      rol: datos.rol as Rol,
      areaId: datos.areaId as string,
      estado: 'invitado',
      creadaEn: ahora.toISOString(),
      hashContrasena: null,
      patron: 'normal',
    };
    db.personas.push(persona);
  }
  const invitacion = emitirInvitacion(persona, ahora);
  db.registrar(actor.id, 'invitacion.creada', 'invitacion', invitacion.id, undefined, {
    personaId: persona.id,
    nombre,
    correo,
    rol: persona.rol,
    areaId: persona.areaId,
  });
  return creado(aPersonaAdmin(persona));
}

function reenviar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const persona = personaDe(ctx);
  if (persona.estado !== 'invitado') {
    throw new ApiFalla(
      409,
      'NO_INVITADO',
      'Solo se reenvía la invitación de una persona invitada.',
    );
  }
  const invitacion = emitirInvitacion(persona);
  db.registrar(actor.id, 'invitacion.reenviada', 'invitacion', invitacion.id, undefined, {
    personaId: persona.id,
  });
  return ok(aPersonaAdmin(persona));
}

function cancelar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const persona = personaDe(ctx);
  if (persona.estado !== 'invitado') {
    throw new ApiFalla(
      409,
      'NO_INVITADO',
      'Solo se cancela la invitación de una persona invitada.',
    );
  }
  const ahora = new Date().toISOString();
  for (const inv of db.invitaciones) {
    if (inv.personaId === persona.id && (inv.estado === 'pendiente' || inv.estado === 'vencida')) {
      const antes = { estado: inv.estado };
      inv.estado = 'cancelada';
      inv.canceladaEn = ahora;
      db.registrar(actor.id, 'invitacion.cancelada', 'invitacion', inv.id, antes, {
        estado: 'cancelada',
        personaId: persona.id,
      });
    }
  }
  // El enlace deja de valer porque la invitación queda cancelada (auth responde TOKEN_CANCELADO).
  persona.estado = 'baja';
  persona.bajaEn = ahora;
  db.registrar(
    actor.id,
    'persona.baja',
    'persona',
    persona.id,
    { estado: 'invitado' },
    { estado: 'baja', bajaEn: ahora },
  );
  return sinContenido();
}

function actualizar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const persona = personaDe(ctx);
  const datos = (ctx.cuerpo ?? {}) as ActualizarPersonaRequest;
  if (persona.estado === 'baja') {
    throw new ApiFalla(409, 'PERSONA_DE_BAJA', 'No se puede modificar a una persona dada de baja.');
  }
  const detalles: Record<string, string> = {};
  if (datos.rol !== undefined && !ROLES.includes(datos.rol)) detalles['rol'] = 'Elige un rol';
  if (datos.areaId !== undefined && datos.areaId !== persona.areaId && !areaActiva(datos.areaId))
    detalles['areaId'] = 'Elige un área activa';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  if (datos.rol !== undefined && datos.rol !== persona.rol && persona.id === actor.id) {
    throw new ApiFalla(409, 'AUTO_ROL', 'No puedes cambiar tu propio rol.');
  }
  const antes = { rol: persona.rol, areaId: persona.areaId };
  if (datos.rol !== undefined) persona.rol = datos.rol;
  if (datos.areaId !== undefined) persona.areaId = datos.areaId;
  const despues = { rol: persona.rol, areaId: persona.areaId };
  if (antes.rol !== despues.rol || antes.areaId !== despues.areaId) {
    db.registrar(actor.id, 'persona.actualizada', 'persona', persona.id, antes, despues);
    // La invitación pendiente activa la cuenta con estos datos.
    for (const inv of db.invitaciones) {
      if (inv.personaId === persona.id && inv.estado === 'pendiente') {
        inv.rol = persona.rol;
        inv.areaId = persona.areaId;
      }
    }
  }
  return ok(aPersonaAdmin(persona));
}

function darDeBaja(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const persona = personaDe(ctx);
  if (persona.id === actor.id) {
    throw new ApiFalla(409, 'AUTO_BAJA', 'No puedes darte de baja a ti mismo.');
  }
  if (persona.estado === 'invitado') {
    throw new ApiFalla(409, 'NO_ACTIVO', 'Aún no activa su cuenta: cancela la invitación.');
  }
  if (persona.estado === 'baja') {
    throw new ApiFalla(409, 'YA_DE_BAJA', 'Esta persona ya está dada de baja.');
  }
  persona.estado = 'baja';
  persona.bajaEn = new Date().toISOString();
  // Sus checadas, solicitudes y confirmaciones se conservan; su sesión deja de ser válida.
  db.registrar(
    actor.id,
    'persona.baja',
    'persona',
    persona.id,
    { estado: 'activo' },
    { estado: 'baja', bajaEn: persona.bajaEn },
  );
  return ok(aPersonaAdmin(persona));
}

export const rutasPersonas: Ruta[] = [
  { metodo: 'GET', patron: '/personas', handler: listar },
  { metodo: 'POST', patron: '/personas', handler: invitar },
  { metodo: 'PATCH', patron: '/personas/:id', handler: actualizar },
  { metodo: 'POST', patron: '/personas/:id/baja', handler: darDeBaja },
  { metodo: 'POST', patron: '/personas/:id/invitacion', handler: reenviar },
  { metodo: 'DELETE', patron: '/personas/:id/invitacion', handler: cancelar },
];
