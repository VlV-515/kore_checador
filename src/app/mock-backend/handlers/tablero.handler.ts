import { AlertaTablero, KpisTablero, PersonaTablero, Tablero, TipoAlerta } from '../../core/models';
import { diaClaveMx, lunesDe, sumarDias } from '../../core/utils/fechas-mx';
import { estadoTras, formatoHoras } from '../../core/utils/horas';
import { ApiFalla } from '../api-falla';
import { ContextoPeticion, ok } from '../contexto';
import { db } from '../mock-db';
import { vigentes } from '../registro';
import type { Ruta } from '../router';
import { requiereRol } from '../sesion';
import { semanaDe } from './registro.handler';

const PRIORIDAD: Record<TipoAlerta, number> = {
  JORNADA_LARGA: 0,
  SOBRE_LIMITE: 1,
  SOLICITUD_PENDIENTE: 2,
  SEMANA_SIN_CONFIRMAR: 3,
};

/**
 * Tablero del admin: estado de ahora, KPIs del día y de la semana y alertas, calculados con las mismas reglas que
 * Checar y Mi registro (checadas vigentes, jornada del día de su ENTRADA, umbrales de la configuración).
 */
export function calcularTablero(areaId: string | null, ahora = new Date()): Tablero {
  const config = db.configuracion;
  const limiteMinutos = config.limiteSemanalHoras * 60;
  const alertaMs = config.alertaJornadaHoras * 3_600_000;
  const hoy = diaClaveMx(ahora);
  const lunes = lunesDe(ahora);
  const lunesAnterior = sumarDias(lunes, -7);

  const activas = db.personas
    .filter((p) => p.estado === 'activo' && (!areaId || p.areaId === areaId))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  const personas: PersonaTablero[] = [];
  const alertas: AlertaTablero[] = [];
  let asistieronHoy = 0;
  let semanaAnteriorSinConfirmar = 0;
  let solicitudesPendientes = 0;

  for (const p of activas) {
    const checadas = vigentes(db.checadasDe(p.id));
    const ultima = checadas.at(-1);
    const estado = estadoTras(ultima?.tipo);
    const semana = semanaDe(p.id, lunes, ahora);
    const diaHoy = semana.dias.find((d) => d.fecha === hoy);
    // Jornada abierta más larga que el umbral (aunque haya empezado la semana anterior).
    const entradaAbierta =
      estado !== 'fuera' ? checadas.filter((c) => c.tipo === 'ENTRADA').at(-1) : undefined;
    const jornadaVencida =
      !!entradaAbierta && ahora.getTime() - new Date(entradaAbierta.ts).getTime() > alertaMs;
    const entradaHoy = checadas.some((c) => c.tipo === 'ENTRADA' && diaClaveMx(c.ts) === hoy);
    if (entradaHoy || (entradaAbierta && !jornadaVencida)) asistieronHoy++;

    personas.push({
      id: p.id,
      nombre: p.nombre,
      areaId: p.areaId,
      estado,
      ...(ultima ? { desde: ultima.ts } : {}),
      minutosHoy: diaHoy?.minutosTrabajados ?? 0,
      minutosSemana: semana.minutosTotales,
      jornadaVencida,
    });

    const alerta = (tipo: TipoAlerta, mensaje: string, desde?: string) =>
      alertas.push({
        id: `${tipo}-${p.id}`,
        tipo,
        personaId: p.id,
        nombre: p.nombre,
        mensaje,
        ...(desde ? { desde } : {}),
      });

    if (jornadaVencida && entradaAbierta) {
      alerta(
        'JORNADA_LARGA',
        `Jornada abierta hace más de ${config.alertaJornadaHoras} h sin registrar salida.`,
        entradaAbierta.ts,
      );
    }
    if (semana.minutosTotales > limiteMinutos) {
      alerta(
        'SOBRE_LIMITE',
        `Lleva ${formatoHoras(semana.minutosTotales)} esta semana (límite ${config.limiteSemanalHoras} h).`,
      );
    }
    const pendientes = db.solicitudes
      .filter((s) => s.personaId === p.id && s.estado === 'pendiente')
      .sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));
    solicitudesPendientes += pendientes.length;
    if (pendientes.length) {
      alerta(
        'SOLICITUD_PENDIENTE',
        pendientes.length === 1
          ? '1 solicitud de corrección por revisar.'
          : `${pendientes.length} solicitudes de corrección por revisar.`,
        pendientes[0].creadaEn,
      );
    }
    // Semana anterior sin confirmar, solo para quien ya estaba activo desde antes de esa semana.
    const activaDesde = p.activadaEn ?? p.creadaEn;
    if (
      config.alertaSemanaSinConfirmar &&
      lunesDe(activaDesde) < lunesAnterior &&
      !semanaDe(p.id, lunesAnterior, ahora).confirmacion
    ) {
      semanaAnteriorSinConfirmar++;
      alerta('SEMANA_SIN_CONFIRMAR', 'No ha confirmado la semana anterior.');
    }
  }

  alertas.sort(
    (a, b) => PRIORIDAD[a.tipo] - PRIORIDAD[b.tipo] || a.nombre.localeCompare(b.nombre, 'es'),
  );

  const kpis: KpisTablero = {
    personas: personas.length,
    enJornada: personas.filter((p) => p.estado === 'en_jornada' && !p.jornadaVencida).length,
    enComida: personas.filter((p) => p.estado === 'en_comida' && !p.jornadaVencida).length,
    fuera: personas.filter((p) => p.estado === 'fuera').length,
    jornadasSinSalida: personas.filter((p) => p.jornadaVencida).length,
    asistieronHoy,
    minutosHoy: personas.reduce((s, p) => s + p.minutosHoy, 0),
    minutosSemana: personas.reduce((s, p) => s + p.minutosSemana, 0),
    sobreLimite: personas.filter((p) => p.minutosSemana > limiteMinutos).length,
    solicitudesPendientes,
    semanaAnteriorSinConfirmar,
  };

  return {
    ahora: ahora.toISOString(),
    semana: lunes,
    areaId,
    limiteMinutos,
    alertaJornadaHoras: config.alertaJornadaHoras,
    kpis,
    personas,
    alertas,
  };
}

function verTablero(ctx: ContextoPeticion) {
  requiereRol(ctx, 'admin');
  const areaId = ctx.query.get('areaId') || null;
  if (areaId && !db.areas.some((a) => a.id === areaId)) {
    throw new ApiFalla(422, 'VALIDACION', 'El área no existe.', { areaId: 'Área no válida' });
  }
  return ok(calcularTablero(areaId));
}

export const rutasTablero: Ruta[] = [{ metodo: 'GET', patron: '/tablero', handler: verTablero }];
