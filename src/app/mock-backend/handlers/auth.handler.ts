import {
  ActivarRequest,
  InvitacionPublica,
  LoginRequest,
  RecuperarRequest,
  RestablecerRequest,
  SesionResponse,
} from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, ok, sinContenido } from '../contexto';
import { correoRecuperacion } from '../correos';
import { hashContrasena } from '../cripto';
import { TokenDb, aPersona, db } from '../mock-db';
import { tokenAleatorio } from '../prng';
import type { Ruta } from '../router';
import { emitirToken, requiereSesion } from '../sesion';

export const MIN_CONTRASENA = 10;
const VIGENCIA_RECUPERACION_MS = 3_600_000;

function cuerpo<T>(ctx: ContextoPeticion): Partial<T> {
  return (ctx.cuerpo ?? {}) as Partial<T>;
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

/** Errores de la contraseña (vacío si es válida). */
function erroresContrasena(contrasena: string): Record<string, string> {
  return contrasena.length < MIN_CONTRASENA
    ? { contrasena: `Mínimo ${MIN_CONTRASENA} caracteres` }
    : {};
}

/** Un solo 422 con todos los campos inválidos. */
function validar(detalles: Record<string, string>): void {
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
}

/** Token vigente y sin usar del tipo pedido; si no, el error correspondiente. */
function tokenVigente(valor: string, tipo: TokenDb['tipo']): TokenDb {
  const registro = db.tokens.find((t) => t.token === valor && t.tipo === tipo);
  const textos =
    tipo === 'invitacion'
      ? {
          el: 'La invitación',
          este: 'Esta invitación',
          valido: 'válida',
          vencido: 'venció. Pide una nueva.',
        }
      : {
          el: 'El enlace de recuperación',
          este: 'Este enlace de recuperación',
          valido: 'válido',
          vencido: 'venció. Pide uno nuevo.',
        };
  if (!registro) throw new ApiFalla(404, 'TOKEN_INVALIDO', `${textos.el} no es ${textos.valido}.`);
  if (registro.usadoEn) throw new ApiFalla(409, 'TOKEN_USADO', `${textos.este} ya se usó.`);
  if (registro.reemplazadoEn) {
    throw new ApiFalla(
      409,
      'TOKEN_REEMPLAZADO',
      'Pediste un enlace más reciente; usa el último que te enviamos.',
    );
  }
  const persona = db.personas.find((p) => p.id === registro.personaId);
  if (tipo === 'invitacion') {
    const invitacion = db.invitaciones.find((i) => i.id === registro.invitacionId);
    // Una invitación solo sirve mientras la persona siga `invitado` (no si ya activó o se dio de baja).
    if (invitacion?.estado === 'cancelada' || (persona && persona.estado === 'baja')) {
      throw new ApiFalla(409, 'TOKEN_CANCELADO', 'Esta invitación fue cancelada.');
    }
    if (persona && persona.estado === 'activo') {
      throw new ApiFalla(409, 'TOKEN_USADO', 'Esta invitación ya se usó.');
    }
  } else if (persona && persona.estado !== 'activo') {
    throw new ApiFalla(404, 'TOKEN_INVALIDO', `${textos.el} no es ${textos.valido}.`);
  }
  if (!persona) throw new ApiFalla(404, 'TOKEN_INVALIDO', `${textos.el} no es ${textos.valido}.`);
  if (new Date(registro.expiraEn).getTime() < Date.now()) {
    throw new ApiFalla(409, 'TOKEN_VENCIDO', `${textos.el} ${textos.vencido}`);
  }
  return registro;
}

async function login(ctx: ContextoPeticion) {
  const datos = cuerpo<LoginRequest>(ctx);
  const correo = texto(datos.correo).toLowerCase();
  const contrasena = typeof datos.contrasena === 'string' ? datos.contrasena : '';
  const persona = db.personas.find((p) => p.correo.toLowerCase() === correo);
  // El hash se calcula siempre (aun sin persona) para no revelar por tiempo si el correo existe.
  const hash = await hashContrasena(persona?.id ?? 'sin-persona', contrasena);
  // Mensaje genérico: no revela si el correo existe, si está de baja o si aún no activa su cuenta.
  if (!persona || persona.estado !== 'activo' || persona.hashContrasena !== hash) {
    if (persona) db.registrar(persona.id, 'login.fallido', 'sesion', persona.id);
    throw new ApiFalla(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.');
  }
  db.registrar(persona.id, 'login', 'sesion', persona.id);
  const respuesta: SesionResponse = { token: emitirToken(persona), persona: aPersona(persona) };
  return ok(respuesta);
}

function yo(ctx: ContextoPeticion) {
  return ok(aPersona(requiereSesion(ctx)));
}

function logout(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  db.registrar(persona.id, 'logout', 'sesion', persona.id);
  return sinContenido();
}

function verInvitacion(ctx: ContextoPeticion) {
  const registro = tokenVigente(ctx.params['token'], 'invitacion');
  const persona = db.personas.find((p) => p.id === registro.personaId);
  if (!persona) throw new ApiFalla(404, 'TOKEN_INVALIDO', 'La invitación no es válida.');
  const respuesta: InvitacionPublica = {
    nombre: persona.nombre,
    correo: persona.correo,
    areaNombre: db.areas.find((a) => a.id === persona.areaId)?.nombre ?? '',
    expiraEn: registro.expiraEn,
  };
  return ok(respuesta);
}

async function activar(ctx: ContextoPeticion) {
  const datos = cuerpo<ActivarRequest>(ctx);
  const registro = tokenVigente(texto(datos.token), 'invitacion');
  const contrasena = typeof datos.contrasena === 'string' ? datos.contrasena : '';
  validar({
    ...erroresContrasena(contrasena),
    ...(datos.aceptaAviso !== true ? { aceptaAviso: 'Debes aceptar el aviso de privacidad' } : {}),
    ...(datos.aceptaAcuerdo !== true
      ? { aceptaAcuerdo: 'Debes aceptar el acuerdo de registro de jornada' }
      : {}),
  });
  const persona = db.personas.find((p) => p.id === registro.personaId);
  if (!persona) throw new ApiFalla(404, 'TOKEN_INVALIDO', 'La invitación no es válida.');
  const ahora = new Date().toISOString();
  const antes = { estado: persona.estado };
  persona.hashContrasena = await hashContrasena(persona.id, contrasena);
  persona.estado = 'activo';
  persona.activadaEn = ahora;
  persona.avisoAceptadoEn = ahora;
  persona.acuerdoAceptadoEn = ahora;
  registro.usadoEn = ahora;
  const invitacion = db.invitaciones.find((i) => i.id === registro.invitacionId);
  if (invitacion) {
    invitacion.estado = 'usada';
    invitacion.usadaEn = ahora;
  }
  db.registrar(persona.id, 'invitacion.aceptada', 'invitacion', invitacion?.id ?? null);
  db.registrar(persona.id, 'persona.activada', 'persona', persona.id, antes, {
    estado: 'activo',
    avisoAceptadoEn: ahora,
    acuerdoAceptadoEn: ahora,
  });
  db.registrar(persona.id, 'login', 'sesion', persona.id);
  const respuesta: SesionResponse = { token: emitirToken(persona), persona: aPersona(persona) };
  return ok(respuesta);
}

function recuperar(ctx: ContextoPeticion) {
  const correo = texto(cuerpo<RecuperarRequest>(ctx).correo).toLowerCase();
  const persona = db.personas.find((p) => p.correo.toLowerCase() === correo);
  // Siempre 204: la respuesta no revela si el correo existe.
  if (persona && persona.estado === 'activo') {
    const ahora = Date.now();
    const token = tokenAleatorio();
    // Un enlace nuevo invalida los anteriores de esa persona.
    db.tokens
      .filter(
        (t) =>
          t.tipo === 'recuperacion' && t.personaId === persona.id && !t.usadoEn && !t.reemplazadoEn,
      )
      .forEach((t) => (t.reemplazadoEn = new Date(ahora).toISOString()));
    const registro: TokenDb = {
      token,
      tipo: 'recuperacion',
      personaId: persona.id,
      creadoEn: new Date(ahora).toISOString(),
      expiraEn: new Date(ahora + VIGENCIA_RECUPERACION_MS).toISOString(),
    };
    db.tokens.push(registro);
    db.correos.push(
      correoRecuperacion({
        id: db.nuevoId('cor'),
        nombre: persona.nombre,
        para: persona.correo,
        token,
        enviadoEn: registro.creadoEn,
        expiraEn: registro.expiraEn,
      }),
    );
    db.registrar(persona.id, 'recuperacion.solicitada', 'sesion', persona.id);
  }
  return sinContenido();
}

function verRecuperacion(ctx: ContextoPeticion) {
  tokenVigente(ctx.params['token'], 'recuperacion');
  return sinContenido();
}

async function restablecer(ctx: ContextoPeticion) {
  const datos = cuerpo<RestablecerRequest>(ctx);
  const registro = tokenVigente(texto(datos.token), 'recuperacion');
  const contrasena = typeof datos.contrasena === 'string' ? datos.contrasena : '';
  validar(erroresContrasena(contrasena));
  const persona = db.personas.find((p) => p.id === registro.personaId);
  if (!persona || persona.estado !== 'activo') {
    throw new ApiFalla(404, 'TOKEN_INVALIDO', 'El enlace de recuperación no es válido.');
  }
  persona.hashContrasena = await hashContrasena(persona.id, contrasena);
  registro.usadoEn = new Date().toISOString();
  db.registrar(persona.id, 'contrasena.restablecida', 'persona', persona.id);
  return sinContenido();
}

export const rutasAuth: Ruta[] = [
  { metodo: 'POST', patron: '/auth/login', handler: login },
  { metodo: 'GET', patron: '/auth/yo', handler: yo },
  { metodo: 'POST', patron: '/auth/logout', handler: logout },
  { metodo: 'GET', patron: '/auth/invitaciones/:token', handler: verInvitacion },
  { metodo: 'POST', patron: '/auth/activar', handler: activar },
  { metodo: 'POST', patron: '/auth/recuperar', handler: recuperar },
  { metodo: 'GET', patron: '/auth/recuperaciones/:token', handler: verRecuperacion },
  { metodo: 'POST', patron: '/auth/restablecer', handler: restablecer },
];
