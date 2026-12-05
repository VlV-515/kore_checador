/** BOM UTF-8: Excel lo necesita para leer acentos y "ñ" al abrir el archivo con doble clic. */
export const BOM_UTF8 = '\uFEFF';

export type CeldaCsv = string | number | null | undefined;

/** Escapa una celda según RFC 4180 (comillas dobles si trae coma, comillas o salto de línea). */
export function celdaCsv(valor: CeldaCsv): string {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  // Evita que Excel interprete como fórmula un texto que empieza con =, +, - o @ (inyección CSV).
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[",\r\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** CSV con BOM, coma como separador y CRLF como fin de línea. */
export function aCsv(filas: readonly (readonly CeldaCsv[])[]): string {
  return BOM_UTF8 + filas.map((f) => f.map(celdaCsv).join(',')).join('\r\n') + '\r\n';
}
