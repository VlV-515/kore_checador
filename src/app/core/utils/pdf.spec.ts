import { generarPdf, recortar } from './pdf';

const texto = (bytes: Uint8Array) => String.fromCharCode(...bytes);

describe('pdf', () => {
  it('genera un PDF válido con xref correcto y texto en WinAnsi', () => {
    const bytes = generarPdf(
      [
        [
          {
            tipo: 'texto',
            x: 40,
            y: 560,
            texto: 'Núñez (área) – año',
            tamano: 12,
            fuente: 'negrita',
          },
          { tipo: 'linea', x1: 40, y1: 550, x2: 750, y2: 550 },
        ],
        [{ tipo: 'rectangulo', x: 40, y: 500, ancho: 100, alto: 20, gris: 0.9 }],
      ],
      { titulo: 'Prueba' },
    );
    const pdf = texto(bytes);
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdf).toContain('/Count 2');
    // "ú" es 0xFA y "–" es 0x96 en WinAnsi; los paréntesis van escapados.
    expect(pdf).toContain('(N\u00fa\u00f1ez \\(\u00e1rea\\) \u0096 a\u00f1o)');
    const xref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(xref, xref + 4)).toBe('xref');
    const offsets = [...pdf.matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
    offsets.forEach((o, i) =>
      expect(pdf.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`),
    );
  });

  it('recorta con puntos suspensivos', () => {
    expect(recortar('Corto', 200, 10)).toBe('Corto');
    const r = recortar('Un texto bastante largo para la columna', 60, 10);
    expect(r.endsWith('…')).toBe(true);
    expect(r.length).toBeLessThan(20);
  });
});
