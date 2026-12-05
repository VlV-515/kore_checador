import { ActualizarAreaRequest, Area, CrearAreaRequest, Lista } from '../../core/models';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, creado, ok } from '../contexto';
import { db } from '../mock-db';
import type { Ruta } from '../router';
import { requiereRol, requiereSesion } from '../sesion';

const CLAVE = /^[A-Z]{2,6}$/;

/** Personas activas o invitadas del área. */
function personasEn(areaId: string): number {
  return db.personas.filter((p) => p.areaId === areaId && p.estado !== 'baja').length;
}

function conConteo(a: Area): Area {
  return { ...a, personas: personasEn(a.id) };
}

/** Catálogo de áreas, ordenado por nombre (catálogo corto: una sola página). El admin recibe el conteo. */
function listar(ctx: ContextoPeticion) {
  const persona = requiereSesion(ctx);
  const items = [...db.areas]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((a) => (persona.rol === 'admin' ? conConteo(a) : { ...a }));
  const lista: Lista<Area> = { items, total: items.length, pagina: 1, tamanoPagina: items.length };
  return ok(lista);
}

function crear(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const datos = (ctx.cuerpo ?? {}) as Partial<CrearAreaRequest>;
  const clave = typeof datos.clave === 'string' ? datos.clave.trim().toUpperCase() : '';
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  const detalles: Record<string, string> = {};
  if (!CLAVE.test(clave)) detalles['clave'] = 'De 2 a 6 letras, sin espacios';
  if (nombre.length < 2 || nombre.length > 60) detalles['nombre'] = 'De 2 a 60 caracteres';
  if (Object.keys(detalles).length) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', detalles);
  }
  if (db.areas.some((a) => a.clave === clave)) {
    throw new ApiFalla(409, 'CLAVE_DUPLICADA', 'Ya existe un área con esa clave.', {
      clave: 'Ya existe un área con esa clave',
    });
  }
  const area: Area = { id: db.nuevoId('a'), clave, nombre, activa: true };
  db.areas.push(area);
  db.registrar(actor.id, 'area.creada', 'area', area.id, undefined, { clave, nombre });
  return creado(conConteo(area));
}

function actualizar(ctx: ContextoPeticion) {
  const actor = requiereRol(ctx, 'admin');
  const area = db.areas.find((a) => a.id === ctx.params['id']);
  if (!area) throw new ApiFalla(404, 'NO_ENCONTRADO', 'El área no existe.');
  const datos = (ctx.cuerpo ?? {}) as ActualizarAreaRequest;
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : undefined;
  if (nombre !== undefined && (nombre.length < 2 || nombre.length > 60)) {
    throw new ApiFalla(422, 'VALIDACION', 'Revisa los campos marcados.', {
      nombre: 'De 2 a 60 caracteres',
    });
  }
  if (datos.activa === false && area.activa && personasEn(area.id)) {
    throw new ApiFalla(
      409,
      'AREA_CON_PERSONAS',
      'No puedes desactivar un área con personas activas o invitadas: cámbialas de área primero.',
    );
  }
  const antes = { nombre: area.nombre, activa: area.activa };
  if (nombre !== undefined) area.nombre = nombre;
  if (typeof datos.activa === 'boolean') area.activa = datos.activa;
  const despues = { nombre: area.nombre, activa: area.activa };
  if (antes.nombre !== despues.nombre || antes.activa !== despues.activa) {
    db.registrar(actor.id, 'area.actualizada', 'area', area.id, antes, despues);
  }
  return ok(conConteo(area));
}

export const rutasAreas: Ruta[] = [
  { metodo: 'GET', patron: '/areas', handler: listar },
  { metodo: 'POST', patron: '/areas', handler: crear },
  { metodo: 'PATCH', patron: '/areas/:id', handler: actualizar },
];
