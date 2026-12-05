import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  ConfirmacionSemana,
  Lista,
  SemanaRegistro,
  SesionResponse,
  Solicitud,
} from '../../core/models';
import { lunesDe, sumarDias } from '../../core/utils/fechas-mx';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('registro y solicitudes', () => {
  let http: HttpClient;
  let headers: HttpHeaders;
  const actual = lunesDe(new Date());
  const anterior = sumarDias(actual, -7);
  const haceDos = sumarDias(actual, -14);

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

  const semana = (lunes: string) =>
    firstValueFrom(http.get<SemanaRegistro>(`/api/v1/registro/semanas/${lunes}`, { headers }));
  const confirmar = (lunes: string) =>
    firstValueFrom(
      http.post<ConfirmacionSemana>(`/api/v1/registro/semanas/${lunes}/confirmacion`, null, {
        headers,
      }),
    );
  const solicitar = (cuerpo: Record<string, unknown>) =>
    firstValueFrom(http.post<Solicitud>('/api/v1/solicitudes', cuerpo, { headers }));

  it('devuelve 7 días con horas, total y límite de 46 h', async () => {
    const s = await semana(anterior);
    expect(s.dias).toHaveLength(7);
    expect(s.dias[0].fecha).toBe(anterior);
    expect(s.limiteMinutos).toBe(46 * 60);
    expect(s.minutosTotales).toBe(s.dias.reduce((t, d) => t + d.minutosTrabajados, 0));
    expect(s.minutosTotales).toBeGreaterThan(20 * 60);
    expect(s.cerrada).toBe(true);
  });

  it('confirma una semana cerrada sin pendientes, una sola vez', async () => {
    const c = await confirmar(anterior);
    expect(c.semana).toBe(anterior);
    expect((await semana(anterior)).confirmacion?.id).toBe(c.id);
    await expect(confirmar(anterior)).rejects.toMatchObject({
      status: 409,
      error: { codigo: 'YA_CONFIRMADA' },
    });
  });

  it('rechaza confirmar la semana en curso y una con solicitudes pendientes', async () => {
    await expect(confirmar(actual)).rejects.toMatchObject({
      status: 409,
      error: { codigo: 'SEMANA_EN_CURSO' },
    });
    const s = await semana(haceDos);
    expect(s.solicitudesPendientes).toBe(1);
    expect(s.motivoNoConfirmable).toBe('SOLICITUDES_PENDIENTES');
    await expect(confirmar(haceDos)).rejects.toMatchObject({
      status: 409,
      error: { codigo: 'SOLICITUDES_PENDIENTES' },
    });
  });

  it('valida el lunes', async () => {
    await expect(semana(sumarDias(actual, 1))).rejects.toMatchObject({ status: 422 });
  });

  it('crea una solicitud con motivo y la rechaza sin motivo o con hora futura', async () => {
    const ts = new Date(Date.now() - 3 * 86_400_000).toISOString();
    await expect(solicitar({ tipo: 'SALIDA', ts, motivo: 'corto' })).rejects.toMatchObject({
      status: 422,
      error: { detalles: { motivo: expect.any(String) } },
    });
    await expect(
      solicitar({
        tipo: 'SALIDA',
        ts: new Date(Date.now() + 86_400_000).toISOString(),
        motivo: 'Motivo suficiente',
      }),
    ).rejects.toMatchObject({ status: 422, error: { detalles: { ts: expect.any(String) } } });
    const antes = db.checadas.length;
    const s = await solicitar({ tipo: 'SALIDA', ts, motivo: '  Olvidé registrar la salida  ' });
    expect(s.estado).toBe('pendiente');
    expect(s.motivo).toBe('Olvidé registrar la salida');
    expect(db.checadas.length).toBe(antes); // nunca modifica ni crea checadas
    const lista = await firstValueFrom(
      http.get<Lista<Solicitud>>('/api/v1/solicitudes', { headers }),
    );
    expect(lista.items[0].id).toBe(s.id);
    expect(lista.items.every((x) => x.personaId === 'p-003')).toBe(true);
  });

  it('no deja corregir checadas ajenas', async () => {
    const ajena = db.checadasDe('p-004')[0];
    await expect(
      solicitar({ tipo: 'SALIDA', ts: ajena.ts, motivo: 'Motivo suficiente', checadaId: ajena.id }),
    ).rejects.toMatchObject({
      status: 422,
      error: { detalles: { checadaId: expect.any(String) } },
    });
  });
});
