import { Checada, TipoChecada } from '../models';
import { agruparJornadas, estadoTras, formatoHHMM, formatoHoras } from './horas';

function checada(tipo: TipoChecada, ts: string): Checada {
  return {
    id: ts,
    personaId: 'p',
    tipo,
    ts,
    ip: '',
    userAgent: '',
    origen: 'web',
    hash: '',
    hashPrev: '',
  };
}

describe('horas', () => {
  it('descuenta la comida', () => {
    const [j] = agruparJornadas([
      checada('ENTRADA', '2026-12-04T15:00:00.000Z'), // 09:00
      checada('INICIO_COMIDA', '2026-12-04T20:00:00.000Z'), // 14:00
      checada('FIN_COMIDA', '2026-12-04T21:00:00.000Z'), // 15:00
      checada('SALIDA', '2026-12-05T00:00:00.000Z'), // 18:00
    ]);
    expect(j.minutosTrabajados).toBe(8 * 60);
    expect(j.minutosComida).toBe(60);
    expect(j.abierta).toBe(false);
  });

  it('asigna al día de la entrada una jornada que cruza medianoche', () => {
    const [j] = agruparJornadas([
      checada('ENTRADA', '2026-12-05T04:00:00.000Z'), // 22:00 del 4
      checada('SALIDA', '2026-12-05T12:00:00.000Z'), // 06:00 del 5
    ]);
    expect(j.dia).toBe('2026-12-04');
    expect(j.minutosTrabajados).toBe(480);
  });

  it('cuenta una jornada abierta hasta ahora (y no suma durante la comida)', () => {
    const entrada = checada('ENTRADA', '2026-12-04T15:00:00.000Z');
    const comida = checada('INICIO_COMIDA', '2026-12-04T17:00:00.000Z');
    const [j] = agruparJornadas([entrada, comida], new Date('2026-12-04T17:30:00.000Z'));
    expect(j.abierta).toBe(true);
    expect(j.minutosTrabajados).toBe(120);
    expect(j.minutosComida).toBe(30);
  });

  it('deriva el estado y formatea', () => {
    expect(estadoTras(null)).toBe('fuera');
    expect(estadoTras('INICIO_COMIDA')).toBe('en_comida');
    expect(estadoTras('FIN_COMIDA')).toBe('en_jornada');
    expect(formatoHoras(425)).toBe('7 h 05 min');
    expect(formatoHoras(45)).toBe('45 min');
    expect(formatoHHMM(425)).toBe('07:05');
  });

  it('cierra como incompleta una jornada sin salida al llegar otra entrada', () => {
    const [vieja, nueva] = agruparJornadas(
      [
        checada('ENTRADA', '2026-12-01T15:00:00.000Z'),
        checada('ENTRADA', '2026-12-04T15:00:00.000Z'),
      ],
      new Date('2026-12-04T16:00:00.000Z'),
    );
    expect(vieja.abierta).toBe(false);
    expect(vieja.incompleta).toBe(true);
    expect(vieja.minutosTrabajados).toBe(0);
    expect(nueva.abierta).toBe(true);
    expect(nueva.minutosTrabajados).toBe(60);
  });
});
