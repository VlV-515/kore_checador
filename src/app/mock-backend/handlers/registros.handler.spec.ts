import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { RegistrosPeriodo, SesionResponse, Solicitud } from '../../core/models';
import { diaClaveMx, sumarDias } from '../../core/utils/fechas-mx';
import { verificarCadena } from '../checadas';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';
import { vigentes } from '../registro';

describe('solicitudes (admin) y registros', () => {
  let http: HttpClient;
  let admin: HttpHeaders;

  const login = (correo: string, contrasena: string) =>
    firstValueFrom(http.post<SesionResponse>('/api/v1/auth/login', { correo, contrasena }));
  const conToken = (token: string) => new HttpHeaders({ Authorization: `Bearer ${token}` });
  const aprobar = (id: string, comentario?: string) =>
    firstValueFrom(
      http.post<Solicitud>(`/api/v1/solicitudes/${id}/aprobar`, { comentario }, { headers: admin }),
    );
  const rechazar = (id: string, comentario?: string) =>
    firstValueFrom(
      http.post<Solicitud>(
        `/api/v1/solicitudes/${id}/rechazar`,
        { comentario },
        { headers: admin },
      ),
    );
  const registros = (params: Record<string, string>) =>
    firstValueFrom(http.get<RegistrosPeriodo>('/api/v1/registros', { headers: admin, params }));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    admin = conToken((await login('admin@demo.kore.test', 'KoreAdmin2027')).token);
  });

  it('aprobar crea una checada con corrigeA encadenada y la original deja de contar', async () => {
    const original = vigentes(db.checadasDe('p-004')).find((c) => c.tipo === 'SALIDA')!;
    const ts = new Date(Date.parse(original.ts) + 30 * 60_000).toISOString();
    const solicitud: Solicitud = {
      id: 'sol-prueba',
      personaId: 'p-004',
      tipo: 'SALIDA',
      ts,
      motivo: 'Salí media hora después.',
      estado: 'pendiente',
      creadaEn: new Date().toISOString(),
      checadaId: original.id,
    };
    db.solicitudes.push(solicitud);
    const r = await aprobar('sol-prueba');
    expect(r.estado).toBe('aprobada');
    const nueva = db.checadas.find((c) => c.id === r.checadaCreadaId)!;
    expect(nueva.corrigeA).toBe(original.id);
    expect(nueva.ts).toBe(ts);
    expect(db.checadas).toContain(original);
    expect(vigentes(db.checadasDe('p-004')).some((c) => c.id === original.id)).toBe(false);
    expect(await verificarCadena(db.checadasDe('p-004'))).toBe(true);
    expect(db.bitacora.slice(-2).map((b) => b.accion)).toEqual([
      'checada.corregida',
      'solicitud.aprobada',
    ]);
    await expect(aprobar('sol-prueba')).rejects.toMatchObject({ status: 409 });

    const dia = diaClaveMx(original.ts);
    const periodo = await registros({ desde: dia, hasta: dia, personaId: 'p-004' });
    const checadas = periodo.personas[0].checadas;
    expect(checadas.find((c) => c.id === original.id)?.corregidaPor).toBe(nueva.id);
    expect(checadas.find((c) => c.id === nueva.id)?.solicitudId).toBe('sol-prueba');
  });

  it('rechazar exige comentario y no crea checadas', async () => {
    const pendiente = db.solicitudes.find((s) => s.estado === 'pendiente')!;
    const total = db.checadas.length;
    await expect(rechazar(pendiente.id)).rejects.toMatchObject({
      status: 422,
      error: { detalles: { comentario: expect.any(String) } },
    });
    const r = await rechazar(pendiente.id, 'No coincide con la bitácora del proyecto.');
    expect(r.estado).toBe('rechazada');
    expect(r.comentario).toBe('No coincide con la bitácora del proyecto.');
    expect(db.checadas.length).toBe(total);
    expect(db.bitacora.at(-1)!.accion).toBe('solicitud.rechazada');
  });

  it('solo el admin resuelve y consulta registros', async () => {
    const empleado = conToken((await login('empleado@demo.kore.test', 'KoreDemo2027')).token);
    await expect(
      firstValueFrom(http.post('/api/v1/solicitudes/sol-001/aprobar', {}, { headers: empleado })),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      firstValueFrom(
        http.get('/api/v1/registros', {
          headers: empleado,
          params: { desde: '2026-11-01', hasta: '2026-11-30' },
        }),
      ),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('consulta un periodo con días, semanas y validación de fechas', async () => {
    const hoy = diaClaveMx(new Date());
    const desde = sumarDias(hoy, -13);
    const r = await registros({ desde, hasta: hoy });
    expect(r.personas.length).toBeGreaterThan(10);
    const ana = r.personas.find((p) => p.personaId === 'p-003')!;
    expect(ana.dias).toHaveLength(14);
    expect(ana.minutosTotales).toBe(ana.dias.reduce((s, d) => s + d.minutosTrabajados, 0));
    expect(ana.semanas.length).toBeGreaterThanOrEqual(2);
    expect(r.personas.every((p) => p.estado !== 'invitado')).toBe(true);
    await expect(registros({ desde: hoy, hasta: desde })).rejects.toMatchObject({ status: 422 });
    await expect(registros({ desde: '2026-01-01', hasta: '2026-12-31' })).rejects.toMatchObject({
      status: 422,
    });
    await expect(registros({ desde: '2026-02-30', hasta: hoy })).rejects.toMatchObject({
      status: 422,
    });
  });
});
