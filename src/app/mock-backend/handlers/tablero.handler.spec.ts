import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Area, Lista, SemanaRegistro, SesionResponse, Tablero } from '../../core/models';
import { lunesDe } from '../../core/utils/fechas-mx';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';
import { vigentes } from '../registro';

describe('tablero y áreas', () => {
  let http: HttpClient;
  let admin: HttpHeaders;
  let empleado: HttpHeaders;

  const login = async (correo: string, contrasena: string) => {
    const r = await firstValueFrom(
      http.post<SesionResponse>('/api/v1/auth/login', { correo, contrasena }),
    );
    return new HttpHeaders({ Authorization: `Bearer ${r.token}` });
  };
  const tablero = (areaId?: string) =>
    firstValueFrom(
      http.get<Tablero>('/api/v1/tablero', {
        headers: admin,
        params: areaId ? { areaId } : {},
      }),
    );

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    admin = await login('admin@demo.kore.test', 'KoreAdmin2027');
    empleado = await login('empleado@demo.kore.test', 'KoreDemo2027');
  });

  it('solo lo ve el admin', async () => {
    await expect(
      firstValueFrom(http.get('/api/v1/tablero', { headers: empleado })),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('los conteos cuadran con las checadas y con Mi registro', async () => {
    const t = await tablero();
    const activas = db.personas.filter((p) => p.estado === 'activo');
    expect(t.kpis.personas).toBe(activas.length);
    expect(t.kpis.enJornada + t.kpis.enComida + t.kpis.fuera + t.kpis.jornadasSinSalida).toBe(
      t.kpis.personas,
    );
    const abiertas = activas.filter((p) => {
      const ultima = vigentes(db.checadasDe(p.id)).at(-1);
      return !!ultima && ultima.tipo !== 'SALIDA';
    }).length;
    expect(t.kpis.enJornada + t.kpis.enComida + t.kpis.jornadasSinSalida).toBe(abiertas);
    // p-022 dejó su jornada abierta desde el último día hábil: cuenta como sin salida, no "en jornada".
    expect(t.personas.find((p) => p.id === 'p-022')!.jornadaVencida).toBe(true);
    expect(t.kpis.jornadasSinSalida).toBeGreaterThanOrEqual(1);
    expect(t.kpis.minutosSemana).toBe(t.personas.reduce((s, p) => s + p.minutosSemana, 0));
    const ana = t.personas.find((p) => p.id === 'p-003')!;
    const semana = await firstValueFrom(
      http.get<SemanaRegistro>(`/api/v1/registro/semanas/${lunesDe(new Date())}`, {
        headers: empleado,
      }),
    );
    expect(ana.minutosSemana).toBe(semana.minutosTotales);
  });

  it('las alertas usan la configuración', async () => {
    const t = await tablero();
    expect(t.alertas.some((a) => a.tipo === 'JORNADA_LARGA' && a.personaId === 'p-022')).toBe(true);
    const sinConfirmar = t.alertas.filter((a) => a.tipo === 'SEMANA_SIN_CONFIRMAR');
    expect(sinConfirmar.length).toBe(t.kpis.semanaAnteriorSinConfirmar);
    expect(sinConfirmar.some((a) => a.personaId === 'p-003')).toBe(true);
    expect(sinConfirmar.some((a) => a.personaId === 'p-004')).toBe(false);
    // El límite sale de la configuración (no depende del día de la semana en que corre la prueba).
    db.configuracion.limiteSemanalHoras = 1;
    const estricto = await tablero();
    expect(estricto.limiteMinutos).toBe(60);
    const conHoras = estricto.personas.filter((p) => p.minutosSemana > 60);
    expect(estricto.kpis.sobreLimite).toBe(conHoras.length);
    expect(estricto.alertas.filter((a) => a.tipo === 'SOBRE_LIMITE').length).toBe(conHoras.length);
    // Orden: jornada larga, límite, solicitudes, confirmaciones.
    const orden = ['JORNADA_LARGA', 'SOBRE_LIMITE', 'SOLICITUD_PENDIENTE', 'SEMANA_SIN_CONFIRMAR'];
    const indices = estricto.alertas.map((a) => orden.indexOf(a.tipo));
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
    // Sin aviso de confirmación, ni KPI ni alertas.
    db.configuracion.alertaSemanaSinConfirmar = false;
    const sinAviso = await tablero();
    expect(sinAviso.kpis.semanaAnteriorSinConfirmar).toBe(0);
    expect(sinAviso.alertas.some((a) => a.tipo === 'SEMANA_SIN_CONFIRMAR')).toBe(false);
  });

  it('el filtro por área afecta todo y un área vacía responde vacío', async () => {
    const t = await tablero('a-scm');
    expect(t.personas.length).toBeGreaterThan(0);
    expect(t.personas.every((p) => p.areaId === 'a-scm')).toBe(true);
    const ids = new Set(t.personas.map((p) => p.id));
    expect(t.alertas.every((a) => ids.has(a.personaId))).toBe(true);
    const vacia = await tablero('a-mkt');
    expect(vacia.personas).toEqual([]);
    expect(vacia.alertas).toEqual([]);
    expect(vacia.kpis.personas).toBe(0);
    await expect(tablero('a-nada')).rejects.toMatchObject({ status: 422 });
  });

  it('refleja una checada nueva', async () => {
    const antes = await tablero();
    await firstValueFrom(http.post('/api/v1/checadas', { tipo: 'ENTRADA' }, { headers: empleado }));
    const despues = await tablero();
    expect(despues.kpis.enJornada).toBe(antes.kpis.enJornada + 1);
    expect(despues.personas.find((p) => p.id === 'p-003')!.estado).toBe('en_jornada');
  });

  it('pide sesión para el catálogo de áreas', async () => {
    await expect(firstValueFrom(http.get('/api/v1/areas'))).rejects.toMatchObject({
      status: 401,
    });
  });

  it('lista las áreas por nombre', async () => {
    const areas = await firstValueFrom(
      http.get<Lista<Area>>('/api/v1/areas', { headers: empleado }),
    );
    expect(areas.total).toBe(db.areas.length);
    const nombres = areas.items.map((a) => a.nombre);
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, 'es')));
  });
});
