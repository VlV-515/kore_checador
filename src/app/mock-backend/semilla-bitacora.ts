import type { Bitacora, Checada, ConfirmacionSemana, Invitacion, Solicitud } from '../core/models';
import type { PersonaDb } from './mock-db';

/** Admin que figura como autor de las altas sembradas. */
const ADMIN_SEMILLA = 'p-001';

interface DatosBitacoraSemilla {
  personas: readonly PersonaDb[];
  invitaciones: readonly Invitacion[];
  checadas: readonly Checada[];
  solicitudes: readonly Solicitud[];
  confirmaciones: readonly ConfirmacionSemana[];
}

/**
 * Bitácora inicial coherente con la semilla: altas e invitaciones, activaciones, bajas, checadas, solicitudes y
 * confirmaciones, con el mismo formato que escriben los handlers. Ordenada por fecha.
 */
export function generarBitacora(datos: DatosBitacoraSemilla): Bitacora[] {
  const entradas: Omit<Bitacora, 'id'>[] = [];
  const agregar = (e: Omit<Bitacora, 'id'>) => entradas.push(e);

  for (const p of datos.personas) {
    const invitacion = datos.invitaciones.find((i) => i.personaId === p.id);
    // Las personas sembradas como activas no tienen registro de invitación: la entrada no apunta a ninguna.
    const invitacionId = invitacion?.id ?? null;
    if (p.id !== ADMIN_SEMILLA) {
      agregar({
        ts: invitacion?.creadaEn ?? p.creadaEn,
        actorId: ADMIN_SEMILLA,
        accion: 'invitacion.creada',
        entidad: 'invitacion',
        entidadId: invitacionId,
        despues: {
          personaId: p.id,
          nombre: p.nombre,
          correo: p.correo,
          rol: p.rol,
          areaId: p.areaId,
        },
      });
    }
    if (p.activadaEn) {
      agregar({
        ts: p.activadaEn,
        actorId: p.id,
        accion: 'invitacion.aceptada',
        entidad: 'invitacion',
        entidadId: invitacionId,
      });
      agregar({
        ts: p.activadaEn,
        actorId: p.id,
        accion: 'persona.activada',
        entidad: 'persona',
        entidadId: p.id,
        antes: { estado: 'invitado' },
        despues: {
          estado: 'activo',
          avisoAceptadoEn: p.activadaEn,
          acuerdoAceptadoEn: p.activadaEn,
        },
      });
    }
    if (p.bajaEn) {
      agregar({
        ts: p.bajaEn,
        actorId: ADMIN_SEMILLA,
        accion: 'persona.baja',
        entidad: 'persona',
        entidadId: p.id,
        antes: { estado: 'activo' },
        despues: { estado: 'baja', bajaEn: p.bajaEn },
      });
    }
  }

  for (const c of datos.checadas) {
    agregar({
      ts: c.ts,
      actorId: c.personaId,
      accion: 'checada.registrada',
      entidad: 'checada',
      entidadId: c.id,
      despues: { tipo: c.tipo, ts: c.ts, origen: c.origen },
    });
  }

  for (const s of datos.solicitudes) {
    agregar({
      ts: s.creadaEn,
      actorId: s.personaId,
      accion: 'solicitud.creada',
      entidad: 'solicitud',
      entidadId: s.id,
      despues: { tipo: s.tipo, ts: s.ts, checadaId: s.checadaId ?? null },
    });
    if (s.estado === 'rechazada' && s.resueltaEn) {
      agregar({
        ts: s.resueltaEn,
        actorId: s.resueltaPor ?? ADMIN_SEMILLA,
        accion: 'solicitud.rechazada',
        entidad: 'solicitud',
        entidadId: s.id,
        antes: { estado: 'pendiente' },
        despues: { estado: 'rechazada', comentario: s.comentario ?? null },
      });
    }
  }

  for (const c of datos.confirmaciones) {
    agregar({
      ts: c.confirmadaEn,
      actorId: c.personaId,
      accion: 'semana.confirmada',
      entidad: 'confirmacionSemana',
      entidadId: c.id,
      despues: { semana: c.semana, minutosTotales: c.minutosTotales },
    });
  }

  return entradas
    .sort((a, b) => a.ts.localeCompare(b.ts))
    .map((e, i) => ({ id: `bit-s${String(i + 1).padStart(5, '0')}`, ...e }));
}
