/**
 * Utilidades de fecha para mostrar en hora de México.
 * Regla: todo se guarda en UTC ISO-8601 y solo se convierte al mostrar.
 */
export const ZONA_MX = 'America/Mexico_City';
export const LOCALE_MX = 'es-MX';

const formatoHora = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: ZONA_MX,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatoHoraSeg = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: ZONA_MX,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const formatoFecha = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: ZONA_MX,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const formatoFechaLarga = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: ZONA_MX,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const formatoFechaHora = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: ZONA_MX,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatoPartes = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_MX,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

type Entrada = string | number | Date;

function aDate(valor: Entrada): Date {
  return valor instanceof Date ? valor : new Date(valor);
}

/** `14:05` en hora de México. */
export function horaMx(valor: Entrada, conSegundos = false): string {
  return (conSegundos ? formatoHoraSeg : formatoHora).format(aDate(valor));
}

/** `04 dic 2026` en hora de México. */
export function fechaMx(valor: Entrada): string {
  return formatoFecha.format(aDate(valor));
}

/** `viernes, 4 de diciembre`. */
export function fechaLargaMx(valor: Entrada): string {
  return formatoFechaLarga.format(aDate(valor));
}

/** `04 dic 2026, 14:05`. */
export function fechaHoraMx(valor: Entrada): string {
  return formatoFechaHora.format(aDate(valor));
}

export interface PartesMx {
  anio: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
  segundo: number;
}

/** Componentes de la fecha en la zona de México. */
export function partesMx(valor: Entrada): PartesMx {
  const partes = Object.fromEntries(
    formatoPartes.formatToParts(aDate(valor)).map((p) => [p.type, p.value]),
  );
  return {
    anio: Number(partes['year']),
    mes: Number(partes['month']),
    dia: Number(partes['day']),
    hora: Number(partes['hour']),
    minuto: Number(partes['minute']),
    segundo: Number(partes['second']),
  };
}

/** Clave de día `YYYY-MM-DD` según el calendario de México. */
export function diaClaveMx(valor: Entrada): string {
  const p = partesMx(valor);
  return `${p.anio}-${String(p.mes).padStart(2, '0')}-${String(p.dia).padStart(2, '0')}`;
}

/**
 * Instante UTC de una hora local de México. Desde 2022 la Ciudad de México no tiene horario de verano:
 * UTC−06:00 todo el año (ADR-017).
 */
export const DESFASE_MX_HORAS = 6;

export function mxAUtc(
  anio: number,
  mes: number,
  dia: number,
  hora = 0,
  minuto = 0,
  segundo = 0,
): Date {
  return new Date(Date.UTC(anio, mes - 1, dia, hora + DESFASE_MX_HORAS, minuto, segundo));
}

/** Día de la semana en México: 1 = lunes … 7 = domingo. */
export function diaSemanaMx(valor: Entrada): number {
  const p = partesMx(valor);
  const d = new Date(Date.UTC(p.anio, p.mes - 1, p.dia)).getUTCDay();
  return d === 0 ? 7 : d;
}

/** Suma días a una clave `YYYY-MM-DD`. */
export function sumarDias(clave: string, dias: number): string {
  const [a, m, d] = clave.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Lunes (`YYYY-MM-DD`) de la semana a la que pertenece el instante, en calendario de México. */
export function lunesDe(valor: Entrada): string {
  return sumarDias(diaClaveMx(valor), 1 - diaSemanaMx(valor));
}

/** `true` si la clave es una fecha válida y cae en lunes. */
export function esLunes(clave: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clave)) return false;
  const [a, m, d] = clave.split('-').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d));
  return fecha.toISOString().slice(0, 10) === clave && fecha.getUTCDay() === 1;
}

/** Instante UTC del inicio (00:00 México) de un día `YYYY-MM-DD`. */
export function inicioDiaMx(clave: string): Date {
  const [a, m, d] = clave.split('-').map(Number);
  return mxAUtc(a, m, d);
}

const formatoDiaCorto = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** `lun 30 nov` para una clave `YYYY-MM-DD`. */
export function diaCortoClave(clave: string): string {
  return formatoDiaCorto.format(new Date(`${clave}T12:00:00Z`)).replace(/\./g, '');
}

const formatoFechaCorta = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});
const formatoFechaCortaAnio = new Intl.DateTimeFormat(LOCALE_MX, {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** `30 nov` (o `30 nov 2026`) para una clave `YYYY-MM-DD`. */
export function fechaCortaClave(clave: string, conAnio = false): string {
  return (conAnio ? formatoFechaCortaAnio : formatoFechaCorta)
    .format(new Date(`${clave}T12:00:00Z`))
    .replace(/\./g, '')
    .replace(/ de /g, ' ');
}
