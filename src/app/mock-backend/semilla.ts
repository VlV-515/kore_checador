import areasJson from '../../assets/mock/areas.json';
import configuracionJson from '../../assets/mock/configuracion.json';
import personasJson from '../../assets/mock/personas.json';
import { Area, Configuracion, CorreoSimulado, Invitacion, Rol } from '../core/models';
import type { EstadoDb, PersonaDb, TokenDb } from './mock-db';
import { correoInvitacion } from './correos';
import { crearPrng, tokenSemilla } from './prng';
import { generarBitacora } from './semilla-bitacora';
import { generarChecadas } from './semilla-checadas';
import { generarSolicitudesYConfirmaciones } from './semilla-solicitudes';

/** Semilla fija del PRNG: todos los que abren el demo ven los mismos datos. */
export const SEMILLA = 2027;

const HORA = 3_600_000;
const DIA = 24 * HORA;

interface PersonaJson {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
  areaId: string;
  estado: string;
  patron: string;
  hashContrasena: string | null;
}

/** Genera el estado inicial a partir de `assets/mock/*.json`, con fechas relativas a `ahora`. */
export async function generarSemilla(ahora: Date): Promise<EstadoDb> {
  const rand = crearPrng(SEMILLA);
  const t = ahora.getTime();
  const iso = (ms: number) => new Date(ms).toISOString();

  const areas: Area[] = (areasJson as Area[]).map((a) => ({ ...a }));

  const personas: PersonaDb[] = (personasJson as PersonaJson[]).map((p, i) => {
    const creada = t - (60 + i) * DIA;
    const base: PersonaDb = {
      id: p.id,
      nombre: p.nombre,
      correo: p.correo,
      rol: p.rol as Rol,
      areaId: p.areaId,
      estado: p.estado as PersonaDb['estado'],
      creadaEn: iso(creada),
      hashContrasena: p.hashContrasena,
      patron: p.patron,
    };
    if (p.estado !== 'invitado') {
      const activada = creada + 2 * HORA;
      base.activadaEn = iso(activada);
      base.avisoAceptadoEn = iso(activada);
      base.acuerdoAceptadoEn = iso(activada);
    }
    if (p.estado === 'baja') base.bajaEn = iso(t - 20 * DIA);
    return base;
  });

  // Invitaciones: una pendiente (vigente) y una vencida, a propósito.
  const invitaciones: Invitacion[] = [];
  const tokens: TokenDb[] = [];
  const correos: CorreoSimulado[] = [];
  const invitados = personas.filter((p) => p.estado === 'invitado');
  invitados.forEach((p, i) => {
    const vencida = i === 1;
    const creada = vencida ? t - 5 * DIA : t - 20 * HORA;
    p.creadaEn = iso(creada);
    const invitacion: Invitacion = {
      id: `inv-${String(i + 1).padStart(3, '0')}`,
      personaId: p.id,
      nombre: p.nombre,
      correo: p.correo,
      areaId: p.areaId,
      rol: p.rol,
      estado: vencida ? 'vencida' : 'pendiente',
      creadaEn: iso(creada),
      expiraEn: iso(creada + 72 * HORA),
    };
    const token = tokenSemilla(rand);
    invitaciones.push(invitacion);
    tokens.push({
      token,
      tipo: 'invitacion',
      personaId: p.id,
      invitacionId: invitacion.id,
      creadoEn: invitacion.creadaEn,
      expiraEn: invitacion.expiraEn,
    });
    const area = areas.find((a) => a.id === p.areaId);
    correos.push(
      correoInvitacion({
        id: `cor-${String(i + 1).padStart(3, '0')}`,
        nombre: p.nombre,
        para: p.correo,
        areaNombre: area?.nombre ?? '',
        token,
        enviadoEn: invitacion.creadaEn,
        expiraEn: invitacion.expiraEn,
      }),
    );
  });

  const configuracion: Configuracion = { ...(configuracionJson as Configuracion) };
  const checadas = await generarChecadas(personas, ahora, crearPrng(SEMILLA + 1));
  const { solicitudes, confirmaciones } = generarSolicitudesYConfirmaciones(
    checadas,
    ahora,
    configuracion.alertaJornadaHoras,
  );
  return {
    areas,
    personas,
    invitaciones,
    tokens,
    correos,
    bitacora: generarBitacora({ personas, invitaciones, checadas, solicitudes, confirmaciones }),
    checadas,
    solicitudes,
    confirmaciones,
    configuracion,
  };
}
