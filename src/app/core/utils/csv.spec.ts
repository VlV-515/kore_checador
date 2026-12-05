import { BOM_UTF8, aCsv, celdaCsv } from './csv';

describe('csv', () => {
  it('agrega BOM, separa con coma y termina con CRLF', () => {
    expect(
      aCsv([
        ['Nombre', 'Área'],
        ['Ana Núñez', 'ERP'],
      ]),
    ).toBe(`${BOM_UTF8}Nombre,Área\r\nAna Núñez,ERP\r\n`);
  });

  it('escapa comas, comillas, saltos de línea y fórmulas', () => {
    expect(celdaCsv('Cadena, suministro')).toBe('"Cadena, suministro"');
    expect(celdaCsv('Dijo "hola"')).toBe('"Dijo ""hola"""');
    expect(celdaCsv('línea 1\nlínea 2')).toBe('"línea 1\nlínea 2"');
    expect(celdaCsv('=SUMA(A1)')).toBe("'=SUMA(A1)");
    expect(celdaCsv(null)).toBe('');
    expect(celdaCsv(42)).toBe('42');
  });
});
