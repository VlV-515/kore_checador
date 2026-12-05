import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Checada, JornadaHoy, SesionResponse, TipoChecada } from '../../core/models';
import { agruparJornadas } from '../../core/utils/horas';
import { HASH_GENESIS, verificarCadena } from '../checadas';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('checadas.handler', () => {
  let http: HttpClient;
  let headers: HttpHeaders;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    const r = await firstValueFrom(
      http.post<SesionResponse>('/api/v1/auth/login', {
        correo: 'empleado@demo.kore.test',
        contrasena: 'KoreDemo2027',
      }),
    );
    headers = new HttpHeaders({ Authorization: `Bearer ${r.token}` });
  });

  const hoy = () => firstValueFrom(http.get<JornadaHoy>('/api/v1/checadas/hoy', { headers }));
  const checar = (tipo: TipoChecada) =>
    firstValueFrom(http.post<Checada>('/api/v1/checadas', { tipo }, { headers }));

  it('la semilla encadena el hash por persona y siembra los casos del demo', async () => {
    const personas = [...new Set(db.checadas.map((c) => c.personaId))];
    expect(personas.length).toBeGreaterThan(15);
    for (const id of personas) expect(await verificarCadena(db.checadasDe(id))).toBe(true);
    expect(db.checadasDe('p-022').at(-1)?.tipo).toBe('ENTRADA'); // jornada abierta
    expect((await hoy()).estado).toBe('fuera'); // la empleada demo empieza fuera
  });

  it('registra una jornada completa con hora del servidor y hash encadenado', async () => {
    const antes = Date.now();
    const anterior = db.checadasDe('p-003').at(-1);
    const entrada = await checar('ENTRADA');
    expect(new Date(entrada.ts).getTime()).toBeGreaterThanOrEqual(antes);
    expect(entrada.hashPrev).toBe(anterior?.hash ?? HASH_GENESIS);
    expect(entrada.ip).toMatch(/^203\.0\.113\./);
    const comida = await checar('INICIO_COMIDA');
    expect(comida.hashPrev).toBe(entrada.hash);
    expect((await hoy()).estado).toBe('en_comida');
    await checar('FIN_COMIDA');
    await checar('SALIDA');
    const j = await hoy();
    expect(j.estado).toBe('fuera');
    expect(j.checadas.map((c) => c.tipo)).toEqual([
      'ENTRADA',
      'INICIO_COMIDA',
      'FIN_COMIDA',
      'SALIDA',
    ]);
    expect(await verificarCadena(db.checadasDe('p-003'))).toBe(true);
    expect(db.bitacora.filter((b) => b.accion === 'checada.registrada')).toHaveLength(4);
  });

  it('responde 409 ante una secuencia inválida', async () => {
    await expect(checar('SALIDA')).rejects.toMatchObject({
      status: 409,
      error: {
        codigo: 'SECUENCIA_INVALIDA',
        detalles: { estado: 'fuera', permitidas: 'ENTRADA' },
      },
    });
    await checar('ENTRADA');
    await expect(checar('ENTRADA')).rejects.toMatchObject({ status: 409 });
    await expect(checar('FIN_COMIDA')).rejects.toMatchObject({ status: 409 });
  });

  it('valida el tipo y oculta checadas ajenas al empleado', async () => {
    await expect(checar('OTRO' as TipoChecada)).rejects.toMatchObject({ status: 422 });
    const ajena = db.checadasDe('p-004')[0];
    await expect(
      firstValueFrom(http.get(`/api/v1/checadas/${ajena.id}`, { headers })),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('pone a una persona por encima de 46 h en la semana anterior', () => {
    const jornadas = agruparJornadas(db.checadasDe('p-008'));
    const maximo = Math.max(
      ...Object.values(
        jornadas.reduce<Record<string, number>>((acc, j) => {
          const d = new Date(`${j.dia}T12:00:00Z`);
          const lunes = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000);
          const clave = lunes.toISOString().slice(0, 10);
          acc[clave] = (acc[clave] ?? 0) + j.minutosTrabajados;
          return acc;
        }, {}),
      ),
    );
    expect(maximo / 60).toBeGreaterThan(46);
  });
});
