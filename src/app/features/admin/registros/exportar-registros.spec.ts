import { RegistrosPeriodo } from '../../../core/models';
import { BOM_UTF8 } from '../../../core/utils/csv';
import { ENCABEZADOS_CSV, nombreArchivo, registrosACsv, registrosAPdf } from './exportar-registros';

const base = {
  personaId: 'p-1',
  hash: 'h',
  hashPrev: 'p',
  userAgent: 'x',
  origen: 'web' as const,
};

// Lunes 30 nov 2026: entrada 09:00 y salida 18:00 (México), corregida a 18:30 con solicitud aprobada.
const datos: RegistrosPeriodo = {
  desde: '2026-11-30',
  hasta: '2026-11-30',
  generadoEn: '2026-12-04T18:00:00.000Z',
  personas: [
    {
      personaId: 'p-1',
      nombre: 'Ana Núñez, Prueba',
      correo: 'ana@demo.kore.test',
      areaId: 'a-scm',
      areaNombre: 'Cadena de suministro (SCM)',
      estado: 'activo',
      minutosTotales: 570,
      dias: [
        {
          fecha: '2026-11-30',
          checadas: [
            {
              ...base,
              id: 'c1',
              tipo: 'ENTRADA',
              ts: '2026-11-30T15:00:00.000Z',
              ip: '203.0.113.1',
            },
            {
              ...base,
              id: 'c3',
              tipo: 'SALIDA',
              ts: '2026-12-01T00:30:00.000Z',
              ip: '203.0.113.9',
              corrigeA: 'c2',
            },
          ],
          minutosTrabajados: 570,
          minutosComida: 0,
          incompleta: false,
          abierta: false,
          abiertaVencida: false,
        },
      ],
      checadas: [
        { ...base, id: 'c1', tipo: 'ENTRADA', ts: '2026-11-30T15:00:00.000Z', ip: '203.0.113.1' },
        {
          ...base,
          id: 'c2',
          tipo: 'SALIDA',
          ts: '2026-12-01T00:00:00.000Z',
          ip: '203.0.113.1',
          corregidaPor: 'c3',
        },
        {
          ...base,
          id: 'c3',
          tipo: 'SALIDA',
          ts: '2026-12-01T00:30:00.000Z',
          ip: '203.0.113.9',
          corrigeA: 'c2',
          solicitudId: 'sol-1',
        },
      ],
      semanas: [
        { semana: '2026-11-30', confirmadaEn: '2026-12-07T16:00:00.000Z', minutosConfirmados: 570 },
      ],
      solicitudes: [],
    },
  ],
};

describe('exportar registros', () => {
  it('CSV con BOM, encabezados y hora de México, con la corrección vinculada', () => {
    const csv = registrosACsv(datos);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const lineas = csv.slice(1).trimEnd().split('\r\n');
    expect(lineas[0]).toBe(ENCABEZADOS_CSV.join(','));
    expect(lineas).toHaveLength(4);
    expect(lineas[1]).toBe(
      '"Ana Núñez, Prueba",ana@demo.kore.test,Cadena de suministro (SCM),30/11/2026,09:00:00,Entrada,09:30,Web,203.0.113.1,,07/12/2026 10:00',
    );
    expect(lineas[2]).toContain('Reemplazada por una corrección (no cuenta)');
    expect(lineas[2]).toContain('30/11/2026,18:00:00,Salida,,');
    expect(lineas[3]).toContain('30/11/2026,18:30:00,Salida,09:30');
    expect(lineas[3]).toContain('Corrige la checada de las 18:00 del 30/11/2026');
  });

  it('PDF con encabezado y nombre de archivo por persona', () => {
    const pdf = String.fromCharCode(...registrosAPdf(datos));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('Total: 09:30 h');
    expect(pdf).toContain('Corregida');
    expect(nombreArchivo(datos, 'csv')).toBe('registros-ana-2026-11-30_2026-11-30.csv');
  });
});
