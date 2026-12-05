import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  AlteracionDemo,
  BitacoraEntrada,
  Configuracion,
  Lista,
  SesionResponse,
  Tablero,
  VerificacionIntegridad,
} from '../../core/models';
import { diaClaveMx } from '../../core/utils/fechas-mx';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('bitácora, integridad y configuración', () => {
  let http: HttpClient;
  let admin: HttpHeaders;

  const login = (correo: string, contrasena: string) =>
    firstValueFrom(http.post<SesionResponse>('/api/v1/auth/login', { correo, contrasena }));
  const conToken = (token: string) => new HttpHeaders({ Authorization: `Bearer ${token}` });
  const bitacora = (params: Record<string, string> = {}) =>
    firstValueFrom(
      http.get<Lista<BitacoraEntrada>>('/api/v1/bitacora', { headers: admin, params }),
    );
  const verificar = () =>
    firstValueFrom(
      http.post<VerificacionIntegridad>('/api/v1/bitacora/verificacion', {}, { headers: admin }),
    );
  const guardar = (datos: Partial<Configuracion>) =>
    firstValueFrom(http.put<Configuracion>('/api/v1/configuracion', datos, { headers: admin }));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    admin = conToken((await login('admin@demo.kore.test', 'KoreAdmin2027')).token);
  });

  it('la semilla trae bitácora y se filtra por persona, entidad y periodo', async () => {
    const todas = await bitacora();
    expect(todas.total).toBeGreaterThan(100);
    expect(todas.items).toHaveLength(20);
    const fechas = todas.items.map((e) => e.ts);
    expect([...fechas].sort().reverse()).toEqual(fechas);

    const ana = await bitacora({ actorId: 'p-003', tamanoPagina: '100' });
    expect(ana.total).toBeGreaterThan(0);
    expect(ana.items.every((e) => e.actorId === 'p-003')).toBe(true);
    expect(ana.items[0].actorNombre).toBe('Ana Lucía Torres Vega');

    const solicitudes = await bitacora({ entidad: 'solicitud' });
    expect(solicitudes.items.every((e) => e.entidad === 'solicitud')).toBe(true);

    const hoy = diaClaveMx(new Date());
    const deHoy = await bitacora({ desde: hoy, hasta: hoy, tamanoPagina: '100' });
    // El login del admin es de hoy.
    expect(deHoy.items.some((e) => e.accion === 'login')).toBe(true);

    await expect(bitacora({ actorId: 'p-999' })).rejects.toMatchObject({ status: 422 });
    await expect(bitacora({ entidad: 'otra' })).rejects.toMatchObject({ status: 422 });
    await expect(bitacora({ desde: '2026-12-05', hasta: '2026-12-01' })).rejects.toMatchObject({
      status: 422,
    });
  });

  it('verificar reporta OK y, tras alterar una checada, la primera rota de la cadena', async () => {
    const ok = await verificar();
    expect(ok.ok).toBe(true);
    expect(ok.rotas).toEqual([]);
    expect(ok.checadas).toBe(db.checadas.length);
    expect(db.bitacora.at(-1)!.accion).toBe('integridad.verificada');

    const alteracion = await firstValueFrom(
      http.post<AlteracionDemo>('/api/v1/demo/checadas/alterar', {}, { headers: admin }),
    );
    const cadena = db.checadasDe(alteracion.personaId);
    const posicion = cadena.findIndex((c) => c.id === alteracion.checadaId) + 1;

    const rota = await verificar();
    expect(rota.ok).toBe(false);
    expect(rota.rotas).toEqual([
      expect.objectContaining({
        personaId: alteracion.personaId,
        checadaId: alteracion.checadaId,
        posicion,
        motivo: 'hash',
      }),
    ]);
  });

  it('configuración: valida rangos, guarda, registra el cambio y recalcula las alertas', async () => {
    const actual = await firstValueFrom(
      http.get<Configuracion>('/api/v1/configuracion', { headers: admin }),
    );
    expect(actual.limiteSemanalHoras).toBe(46);

    await expect(guardar({ ...actual, limiteSemanalHoras: 60 })).rejects.toMatchObject({
      status: 422,
      error: { detalles: { limiteSemanalHoras: expect.any(String) } },
    });
    await expect(guardar({ ...actual, limiteSemanalHoras: 40.5 })).rejects.toMatchObject({
      status: 422,
    });
    await expect(guardar({ ...actual, retencionAnios: 1 })).rejects.toMatchObject({
      status: 422,
      error: { detalles: { retencionAnios: expect.any(String) } },
    });
    expect(db.configuracion.limiteSemanalHoras).toBe(46);

    const antes = await firstValueFrom(http.get<Tablero>('/api/v1/tablero', { headers: admin }));
    const guardada = await guardar({ ...actual, limiteSemanalHoras: 1 });
    expect(guardada.limiteSemanalHoras).toBe(1);
    const ultima = db.bitacora.at(-1)!;
    expect(ultima.accion).toBe('configuracion.actualizada');
    expect(ultima.antes).toEqual({ limiteSemanalHoras: 46 });
    expect(ultima.despues).toEqual({ limiteSemanalHoras: 1 });

    const despues = await firstValueFrom(http.get<Tablero>('/api/v1/tablero', { headers: admin }));
    const limite = (t: Tablero) => t.alertas.filter((a) => a.tipo === 'SOBRE_LIMITE').length;
    expect(limite(despues)).toBeGreaterThan(limite(antes));

    // Guardar sin cambios no agrega entradas.
    const total = db.bitacora.length;
    await guardar(guardada);
    expect(db.bitacora.length).toBe(total);
  });

  it('solo el admin consulta la bitácora, verifica y cambia la configuración', async () => {
    const empleado = conToken((await login('empleado@demo.kore.test', 'KoreDemo2027')).token);
    for (const peticion of [
      http.get('/api/v1/bitacora', { headers: empleado }),
      http.post('/api/v1/bitacora/verificacion', {}, { headers: empleado }),
      http.get('/api/v1/configuracion', { headers: empleado }),
      http.put('/api/v1/configuracion', {}, { headers: empleado }),
    ]) {
      await expect(firstValueFrom(peticion)).rejects.toMatchObject({ status: 403 });
    }
  });

  it('reporta enlace roto, solo la primera rota de cada cadena y una por persona', async () => {
    const ana = db.checadasDe('p-003');
    const otra = db.checadasDe('p-004');
    // Dos alteraciones en la cadena de Ana: se reporta solo la primera (enlace roto).
    ana[10].hashPrev = 'f'.repeat(64);
    ana[20].ts = new Date(Date.parse(ana[20].ts) + 60_000).toISOString();
    otra[5].ip = '198.51.100.250';
    const r = await verificar();
    expect(r.ok).toBe(false);
    expect(r.rotas).toHaveLength(2);
    const deAna = r.rotas.find((x) => x.personaId === 'p-003')!;
    expect(deAna).toMatchObject({ checadaId: ana[10].id, posicion: 11, motivo: 'enlace' });
    const deOtra = r.rotas.find((x) => x.personaId === 'p-004')!;
    expect(deOtra).toMatchObject({ checadaId: otra[5].id, posicion: 6, motivo: 'hash' });
  });

  it('el periodo usa días de México (UTC−6) en los bordes', async () => {
    const dia = '2026-11-10';
    const marca = (id: string, ts: string) =>
      db.bitacora.push({
        id,
        ts,
        actorId: null,
        accion: 'prueba.borde',
        entidad: 'area',
        entidadId: null,
      });
    marca('bit-borde-1', '2026-11-11T05:59:00.000Z'); // 23:59 del 10 en México
    marca('bit-borde-2', '2026-11-11T06:00:00.000Z'); // 00:00 del 11 en México
    const delDia = await bitacora({ accion: 'prueba.borde', desde: dia, hasta: dia });
    expect(delDia.items.map((e) => e.id)).toEqual(['bit-borde-1']);
    const delSiguiente = await bitacora({
      accion: 'prueba.borde',
      desde: '2026-11-11',
      hasta: '2026-11-11',
    });
    expect(delSiguiente.items.map((e) => e.id)).toEqual(['bit-borde-2']);
  });
});
