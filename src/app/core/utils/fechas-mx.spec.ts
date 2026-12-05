import {
  diaClaveMx,
  diaSemanaMx,
  esLunes,
  horaMx,
  lunesDe,
  mxAUtc,
  partesMx,
  sumarDias,
} from './fechas-mx';

describe('fechas-mx', () => {
  it('convierte UTC a hora de México (UTC-6)', () => {
    expect(horaMx('2026-12-04T15:30:00.000Z')).toBe('09:30');
  });

  it('asigna el día según el calendario de México', () => {
    // 03:00 UTC del 5 de diciembre = 21:00 del 4 en CDMX
    expect(diaClaveMx('2026-12-05T03:00:00.000Z')).toBe('2026-12-04');
  });

  it('entrega las partes en la zona de México', () => {
    expect(partesMx('2026-01-01T06:00:00.000Z')).toEqual({
      anio: 2026,
      mes: 1,
      dia: 1,
      hora: 0,
      minuto: 0,
      segundo: 0,
    });
  });

  it('convierte hora local de México a UTC y calcula el día de la semana', () => {
    expect(mxAUtc(2026, 12, 4, 9, 30).toISOString()).toBe('2026-12-04T15:30:00.000Z');
    expect(diaSemanaMx('2026-12-07T15:00:00.000Z')).toBe(1); // lunes
    expect(diaSemanaMx('2026-12-07T03:00:00.000Z')).toBe(7); // domingo 21:00 en CDMX
  });

  it('calcula el lunes de la semana en calendario de México', () => {
    expect(lunesDe('2026-12-04T15:00:00.000Z')).toBe('2026-11-30'); // viernes
    expect(lunesDe('2026-12-07T03:00:00.000Z')).toBe('2026-11-30'); // domingo 21:00 CDMX
    expect(lunesDe('2026-12-07T07:00:00.000Z')).toBe('2026-12-07'); // lunes 01:00 CDMX
    expect(sumarDias('2026-12-28', 7)).toBe('2027-01-04');
    expect(esLunes('2026-11-30')).toBe(true);
    expect(esLunes('2026-12-01')).toBe(false);
    expect(esLunes('2026-02-30')).toBe(false);
  });
});
