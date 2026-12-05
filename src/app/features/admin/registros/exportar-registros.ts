import {
  ChecadaRegistro,
  DiaRegistro,
  RegistroPersona,
  RegistrosPeriodo,
  SemanaPeriodo,
} from '../../../core/models';
import { CeldaCsv, aCsv } from '../../../core/utils/csv';
import { fechaCortaClave, lunesDe, partesMx } from '../../../core/utils/fechas-mx';
import { formatoHHMM } from '../../../core/utils/horas';
import { CARTA_HORIZONTAL, ElementoPdf, generarPdf, recortar } from '../../../core/utils/pdf';
import { ORIGEN_CHECADA, TIPO_CHECADA } from '../../../shared/presentacion/checadas';

const dos = (n: number) => String(n).padStart(2, '0');

/** `04/12/2026` (México). */
export function fechaNumerica(valor: string | Date): string {
  const p = partesMx(valor);
  return `${dos(p.dia)}/${dos(p.mes)}/${p.anio}`;
}

/** `14:05:09` (México). */
export function horaNumerica(valor: string | Date, conSegundos = true): string {
  const p = partesMx(valor);
  return `${dos(p.hora)}:${dos(p.minuto)}${conSegundos ? `:${dos(p.segundo)}` : ''}`;
}

/** `04/12/2026` para una clave `YYYY-MM-DD`. */
function fechaClave(clave: string): string {
  const [a, m, d] = clave.split('-');
  return `${d}/${m}/${a}`;
}

/** Texto de la corrección vinculada a una checada. */
export function textoCorreccion(c: ChecadaRegistro, todas: readonly ChecadaRegistro[]): string {
  if (c.corregidaPor) return 'Reemplazada por una corrección (no cuenta)';
  if (c.corrigeA) {
    const original = todas.find((o) => o.id === c.corrigeA);
    return original
      ? `Corrige la checada de las ${horaNumerica(original.ts, false)} del ${fechaNumerica(original.ts)}`
      : 'Corrección aprobada';
  }
  if (c.solicitudId) return 'Checada faltante agregada por solicitud';
  return '';
}

/** Día (del periodo) en el que cuenta una checada vigente: el de la ENTRADA de su jornada. */
function diaDe(c: ChecadaRegistro, dias: readonly DiaRegistro[]): DiaRegistro | undefined {
  return dias.find((d) => d.checadas.some((x) => x.id === c.id));
}

function confirmacionDe(r: RegistroPersona, lunes: string): string {
  const s = r.semanas.find((x) => x.semana === lunes);
  if (!s?.confirmadaEn) return 'Sin confirmar';
  const fecha = `${fechaNumerica(s.confirmadaEn)} ${horaNumerica(s.confirmadaEn, false)}`;
  return cambioTrasConfirmar(s) ? `${fecha} (corregida después)` : fecha;
}

/** La semana confirmada cambió después (una corrección aprobada movió sus horas). */
export function cambioTrasConfirmar(s: SemanaPeriodo): boolean {
  return (
    !!s.confirmadaEn &&
    s.minutosActuales !== undefined &&
    s.minutosActuales !== (s.minutosConfirmados ?? 0)
  );
}

export const ENCABEZADOS_CSV = [
  'Nombre',
  'Correo',
  'Área',
  'Fecha',
  'Hora',
  'Tipo',
  'Horas del día',
  'Origen',
  'IP',
  'Corrección',
  'Semana confirmada',
];

/** Una fila por checada (incluidas las reemplazadas), fechas y horas de México. */
export function registrosACsv(datos: RegistrosPeriodo): string {
  const filas: CeldaCsv[][] = [ENCABEZADOS_CSV];
  for (const r of datos.personas) {
    for (const c of r.checadas) {
      const dia = c.corregidaPor ? undefined : diaDe(c, r.dias);
      filas.push([
        r.nombre,
        r.correo,
        r.areaNombre,
        fechaNumerica(c.ts),
        horaNumerica(c.ts),
        TIPO_CHECADA[c.tipo].label,
        dia ? formatoHHMM(dia.minutosTrabajados) : '',
        ORIGEN_CHECADA[c.origen],
        c.ip,
        textoCorreccion(c, r.checadas),
        confirmacionDe(r, lunesDe(dia ? `${dia.fecha}T12:00:00-06:00` : c.ts)),
      ]);
    }
  }
  return aCsv(filas);
}

export function nombreArchivo(datos: RegistrosPeriodo, extension: 'csv' | 'pdf'): string {
  const persona = datos.personas.length === 1 ? `-${datos.personas[0].correo.split('@')[0]}` : '';
  return `registros${persona}-${datos.desde}_${datos.hasta}.${extension}`;
}

/** Primera hora de un tipo en el día (o la última, para la salida). */
function horaDe(dia: DiaRegistro, tipo: ChecadaRegistro['tipo'], ultima = false): string {
  const delTipo = dia.checadas.filter((c) => c.tipo === tipo);
  const c = ultima ? delTipo.at(-1) : delTipo[0];
  return c ? horaNumerica(c.ts, false) : '—';
}

function notasDia(dia: DiaRegistro, r: RegistroPersona): string {
  const notas: string[] = [];
  if (dia.checadas.some((c) => c.corrigeA || r.checadas.find((x) => x.id === c.id)?.solicitudId))
    notas.push('Corregida');
  if (dia.abiertaVencida) notas.push('Abierta sin salida');
  else if (dia.abierta) notas.push('En curso');
  if (dia.incompleta) notas.push('Sin salida');
  return notas.join(' · ');
}

const MARGEN = 40;
const COLUMNAS = [
  { titulo: 'Fecha', ancho: 110 },
  { titulo: 'Entrada', ancho: 70 },
  { titulo: 'Inicio comida', ancho: 90 },
  { titulo: 'Fin comida', ancho: 80 },
  { titulo: 'Salida', ancho: 70 },
  { titulo: 'Comida', ancho: 60 },
  { titulo: 'Horas', ancho: 60 },
  { titulo: 'Notas', ancho: 172 },
];

/** Reporte PDF: una sección por persona con sus días trabajados, total y confirmaciones semanales. */
export function registrosAPdf(datos: RegistrosPeriodo): Uint8Array {
  const { ancho, alto } = CARTA_HORIZONTAL;
  const paginas: ElementoPdf[][] = [];
  let actual: ElementoPdf[] = [];
  let y = 0;
  const generado = `${fechaNumerica(datos.generadoEn)} ${horaNumerica(datos.generadoEn, false)}`;
  const periodo = `${fechaCortaClave(datos.desde, true)} – ${fechaCortaClave(datos.hasta, true)}`;

  const nuevaPagina = () => {
    actual = [];
    paginas.push(actual);
    actual.push(
      {
        tipo: 'texto',
        x: MARGEN,
        y: alto - 40,
        texto: 'Kore Checador · Registro de jornada',
        tamano: 14,
        fuente: 'negrita',
      },
      {
        tipo: 'texto',
        x: MARGEN,
        y: alto - 56,
        texto: `Periodo: ${periodo} · Generado el ${generado} (hora de México)`,
        tamano: 9,
        gris: 0.35,
      },
      { tipo: 'linea', x1: MARGEN, y1: alto - 64, x2: ancho - MARGEN, y2: alto - 64 },
    );
    y = alto - 88;
  };
  const asegurar = (espacio: number) => {
    if (y - espacio < 50) nuevaPagina();
  };
  const encabezadoTabla = () => {
    actual.push({
      tipo: 'rectangulo',
      x: MARGEN,
      y: y - 4,
      ancho: ancho - 2 * MARGEN,
      alto: 16,
      gris: 0.92,
    });
    let x = MARGEN + 4;
    for (const col of COLUMNAS) {
      actual.push({
        tipo: 'texto',
        x,
        y,
        texto: col.titulo,
        tamano: 8,
        fuente: 'negrita',
        gris: 0.25,
      });
      x += col.ancho;
    }
    y -= 18;
  };

  nuevaPagina();
  if (!datos.personas.length) {
    actual.push({ tipo: 'texto', x: MARGEN, y, texto: 'Sin registros en el periodo.', tamano: 10 });
  }
  for (const r of datos.personas) {
    const dias = r.dias.filter((d) => d.checadas.length);
    asegurar(70);
    actual.push(
      {
        tipo: 'texto',
        x: MARGEN,
        y,
        texto: recortar(r.nombre, 420, 12, 'negrita'),
        tamano: 12,
        fuente: 'negrita',
      },
      {
        tipo: 'texto',
        x: ancho - MARGEN - 160,
        y,
        texto: `Total: ${formatoHHMM(r.minutosTotales)} h`,
        tamano: 12,
        fuente: 'negrita',
      },
    );
    y -= 14;
    actual.push({
      tipo: 'texto',
      x: MARGEN,
      y,
      texto: `${r.areaNombre} · ${r.correo}${r.estado === 'baja' ? ' · De baja' : ''} · ${dias.length} ${dias.length === 1 ? 'día' : 'días'} con registro`,
      tamano: 9,
      gris: 0.35,
    });
    y -= 20;
    if (dias.length) encabezadoTabla();
    for (const dia of dias) {
      if (y < 60) {
        nuevaPagina();
        encabezadoTabla();
      }
      const celdas = [
        fechaCortaClave(dia.fecha, true),
        horaDe(dia, 'ENTRADA'),
        horaDe(dia, 'INICIO_COMIDA'),
        horaDe(dia, 'FIN_COMIDA'),
        horaDe(dia, 'SALIDA', true),
        dia.minutosComida ? formatoHHMM(dia.minutosComida) : '—',
        dia.minutosTrabajados ? formatoHHMM(dia.minutosTrabajados) : '—',
        notasDia(dia, r),
      ];
      let x = MARGEN + 4;
      celdas.forEach((texto, i) => {
        actual.push({
          tipo: 'texto',
          x,
          y,
          texto: recortar(texto, COLUMNAS[i].ancho - 8, 9),
          tamano: 9,
        });
        x += COLUMNAS[i].ancho;
      });
      actual.push({
        tipo: 'linea',
        x1: MARGEN,
        y1: y - 5,
        x2: ancho - MARGEN,
        y2: y - 5,
        gris: 0.88,
      });
      y -= 16;
    }
    asegurar(16 * r.semanas.length + 10);
    for (const s of r.semanas) {
      const texto = s.confirmadaEn
        ? `Semana del ${fechaClave(s.semana)}: confirmada el ${fechaNumerica(s.confirmadaEn)} a las ${horaNumerica(s.confirmadaEn, false)} (${formatoHHMM(s.minutosConfirmados ?? 0)} h)${cambioTrasConfirmar(s) ? ` · corregida después: ${formatoHHMM(s.minutosActuales ?? 0)} h` : ''}`
        : `Semana del ${fechaClave(s.semana)}: sin confirmar`;
      actual.push({
        tipo: 'texto',
        x: MARGEN,
        y,
        texto,
        tamano: 9,
        gris: s.confirmadaEn ? 0.2 : 0.45,
      });
      y -= 13;
    }
    y -= 16;
  }
  paginas.forEach((p, i) =>
    p.push({
      tipo: 'texto',
      x: ancho - MARGEN - 70,
      y: 24,
      texto: `Página ${i + 1} de ${paginas.length}`,
      tamano: 8,
      gris: 0.45,
    }),
  );
  return generarPdf(paginas, { titulo: `Registro de jornada ${datos.desde} a ${datos.hasta}` });
}
