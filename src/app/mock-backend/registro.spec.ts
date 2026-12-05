import { Checada, TipoChecada } from '../core/models';
import { mxAUtc } from '../core/utils/fechas-mx';
import { calcularSemana, vigentes } from './registro';

function checada(id: string, tipo: TipoChecada, ts: Date, corrigeA?: string): Checada {
  return {
    id,
    personaId: 'p-x',
    tipo,
    ts: ts.toISOString(),
    ip: '203.0.113.10',
    userAgent: 'Prueba',
    origen: 'web',
    hash: 'a'.repeat(64),
    hashPrev: '0'.repeat(64),
    ...(corrigeA ? { corrigeA } : {}),
  };
}

// Semana del lunes 2026-11-23.
const lunes = '2026-11-23';

describe('calcularSemana', () => {
  it('suma jornadas cerradas por día y marca la semana cerrada tras el domingo', () => {
    const c = [
      checada('1', 'ENTRADA', mxAUtc(2026, 11, 23, 9, 0)),
      checada('2', 'SALIDA', mxAUtc(2026, 11, 23, 17, 30)),
    ];
    const r = calcularSemana(c, lunes, mxAUtc(2026, 12, 1, 10, 0), 12);
    expect(r.dias[0].minutosTrabajados).toBe(510);
    expect(r.minutosTotales).toBe(510);
    expect(r.cerrada).toBe(true);
  });

  it('una jornada abierta suma hasta ahora, salvo que pase de la alerta', () => {
    const c = [checada('1', 'ENTRADA', mxAUtc(2026, 11, 25, 9, 0))];
    const viva = calcularSemana(c, lunes, mxAUtc(2026, 11, 25, 13, 0), 12);
    expect(viva.dias[2]).toMatchObject({
      abierta: true,
      abiertaVencida: false,
      minutosTrabajados: 240,
    });
    const olvidada = calcularSemana(c, lunes, mxAUtc(2026, 11, 26, 13, 0), 12);
    expect(olvidada.dias[2]).toMatchObject({
      abierta: true,
      abiertaVencida: true,
      minutosTrabajados: 0,
    });
    expect(olvidada.minutosTotales).toBe(0);
  });

  it('vigentes reemplaza la checada corregida por su corrección', () => {
    const c = [
      checada('1', 'ENTRADA', mxAUtc(2026, 11, 23, 9, 0)),
      checada('2', 'SALIDA', mxAUtc(2026, 11, 23, 23, 0)),
      checada('3', 'SALIDA', mxAUtc(2026, 11, 23, 18, 0), '2'),
    ];
    expect(vigentes(c).map((x) => x.id)).toEqual(['1', '3']);
  });
});
