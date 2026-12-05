/**
 * Generador mínimo de PDF 1.4 (sin dependencias): páginas de texto con Helvetica y Helvetica-Bold, líneas y
 * rectángulos. El texto se codifica en WinAnsi, que cubre el español (acentos, ñ, ¿, ¡, «», –, —, …).
 */
export type FuentePdf = 'normal' | 'negrita';

export interface TextoPdf {
  tipo: 'texto';
  x: number;
  y: number;
  texto: string;
  tamano: number;
  fuente?: FuentePdf;
  /** Gris de 0 (negro) a 1 (blanco). */
  gris?: number;
}

export interface LineaPdf {
  tipo: 'linea';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  gris?: number;
}

export interface RectanguloPdf {
  tipo: 'rectangulo';
  x: number;
  y: number;
  ancho: number;
  alto: number;
  gris: number;
}

export type ElementoPdf = TextoPdf | LineaPdf | RectanguloPdf;

/** Carta horizontal en puntos (1/72 in). */
export const CARTA_HORIZONTAL = { ancho: 792, alto: 612 };

/** Caracteres fuera de Latin-1 que WinAnsi sí tiene (posiciones 0x80–0x9F). */
const WIN_ANSI: Record<string, number> = {
  '€': 0x80,
  '‚': 0x82,
  ƒ: 0x83,
  '„': 0x84,
  '…': 0x85,
  '†': 0x86,
  '‡': 0x87,
  ˆ: 0x88,
  '‰': 0x89,
  Š: 0x8a,
  '‹': 0x8b,
  Œ: 0x8c,
  Ž: 0x8e,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  '˜': 0x98,
  '™': 0x99,
  š: 0x9a,
  '›': 0x9b,
  œ: 0x9c,
  ž: 0x9e,
  Ÿ: 0x9f,
};

function codigoWinAnsi(caracter: string): number {
  const c = caracter.codePointAt(0) ?? 63;
  if (c < 0x80 || (c >= 0xa0 && c <= 0xff)) return c;
  return WIN_ANSI[caracter] ?? 63; // "?"
}

/** Cadena literal PDF `( … )` con escapes y bytes WinAnsi (uno por carácter). */
function literal(texto: string): string {
  let salida = '';
  for (const caracter of texto) {
    const c = codigoWinAnsi(caracter);
    if (c === 0x28 || c === 0x29 || c === 0x5c) salida += `\\${String.fromCharCode(c)}`;
    else if (c < 0x20) salida += ' ';
    else salida += String.fromCharCode(c);
  }
  return `(${salida})`;
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();

/** Ancho aproximado del texto en puntos (Helvetica: ~0.52 em promedio; negrita ~0.56). */
export function anchoAproximado(
  texto: string,
  tamano: number,
  fuente: FuentePdf = 'normal',
): number {
  return [...texto].length * tamano * (fuente === 'negrita' ? 0.56 : 0.52);
}

/** Recorta el texto con "…" para que quepa en `ancho` puntos. */
export function recortar(
  texto: string,
  ancho: number,
  tamano: number,
  fuente: FuentePdf = 'normal',
): string {
  if (anchoAproximado(texto, tamano, fuente) <= ancho) return texto;
  const caracteres = [...texto];
  while (caracteres.length && anchoAproximado(caracteres.join('') + '…', tamano, fuente) > ancho) {
    caracteres.pop();
  }
  return caracteres.join('') + '…';
}

function contenido(elementos: readonly ElementoPdf[]): string {
  return elementos
    .map((e) => {
      switch (e.tipo) {
        case 'texto':
          return `BT ${num(e.gris ?? 0)} g /${e.fuente === 'negrita' ? 'F2' : 'F1'} ${num(e.tamano)} Tf ${num(e.x)} ${num(e.y)} Td ${literal(e.texto)} Tj ET`;
        case 'linea':
          return `${num(e.gris ?? 0.75)} G 0.5 w ${num(e.x1)} ${num(e.y1)} m ${num(e.x2)} ${num(e.y2)} l S`;
        case 'rectangulo':
          return `${num(e.gris)} g ${num(e.x)} ${num(e.y)} ${num(e.ancho)} ${num(e.alto)} re f`;
      }
    })
    .join('\n');
}

/** Arma el documento: una lista de elementos por página (origen abajo a la izquierda). */
export function generarPdf(
  paginas: readonly (readonly ElementoPdf[])[],
  opciones: { titulo: string; ancho?: number; alto?: number },
): Uint8Array {
  const ancho = opciones.ancho ?? CARTA_HORIZONTAL.ancho;
  const alto = opciones.alto ?? CARTA_HORIZONTAL.alto;
  const objetos: string[] = [];
  const agregar = (cuerpo: string) => objetos.push(cuerpo) - 1 + 1; // número de objeto (desde 1)
  const catalogo = agregar('');
  const raiz = agregar('');
  const f1 = agregar(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  );
  const f2 = agregar(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  );
  const info = agregar(`<< /Title ${literal(opciones.titulo)} /Producer (Kore Checador) >>`);
  const hojas: number[] = [];
  for (const elementos of paginas.length ? paginas : [[]]) {
    const flujo = contenido(elementos);
    const c = agregar(`<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`);
    hojas.push(
      agregar(
        `<< /Type /Page /Parent ${raiz} 0 R /MediaBox [0 0 ${ancho} ${alto}] ` +
          `/Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`,
      ),
    );
  }
  objetos[catalogo - 1] = `<< /Type /Catalog /Pages ${raiz} 0 R >>`;
  objetos[raiz - 1] =
    `<< /Type /Pages /Kids [${hojas.map((h) => `${h} 0 R`).join(' ')}] /Count ${hojas.length} >>`;

  // La segunda línea (bytes > 127) avisa a lectores y transferencias que el archivo es binario.
  let salida = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const desplazamientos: number[] = [];
  objetos.forEach((cuerpo, i) => {
    desplazamientos.push(salida.length);
    salida += `${i + 1} 0 obj\n${cuerpo}\nendobj\n`;
  });
  const xref = salida.length;
  salida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  salida += desplazamientos.map((d) => `${String(d).padStart(10, '0')} 00000 n \n`).join('');
  salida += `trailer\n<< /Size ${objetos.length + 1} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Todos los caracteres ya son bytes (0–255): la longitud de la cadena es la de los bytes.
  return Uint8Array.from(salida, (c) => c.charCodeAt(0));
}
