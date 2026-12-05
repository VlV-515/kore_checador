import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CorreoSimulado, SesionResponse } from '../../core/models';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('auth.handler', () => {
  let http: HttpClient;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
  });

  const login = (correo: string, contrasena: string) =>
    firstValueFrom(http.post<SesionResponse>('/api/v1/auth/login', { correo, contrasena }));

  it('inicia sesión con credenciales válidas y devuelve token + persona sin hash', async () => {
    const r = await login('admin@demo.kore.test', 'KoreAdmin2027');
    expect(r.token.split('.').length).toBe(3);
    expect(r.persona.rol).toBe('admin');
    expect('hashContrasena' in r.persona).toBe(false);
  });

  it('responde el mismo error genérico si el correo no existe, la contraseña falla o hay baja', async () => {
    const errores = await Promise.all([
      login('nadie@demo.kore.test', 'x').catch((e) => e.error),
      login('empleado@demo.kore.test', 'mal-contrasena').catch((e) => e.error),
      login('gerardo.fajardo@demo.kore.test', 'KoreDemo2027').catch((e) => e.error),
    ]);
    for (const e of errores) {
      expect(e).toEqual({
        codigo: 'CREDENCIALES_INVALIDAS',
        mensaje: 'Correo o contraseña incorrectos.',
      });
    }
  });

  it('activa una invitación una sola vez y rechaza la vencida', async () => {
    const correos = await firstValueFrom(http.get<CorreoSimulado[]>('/api/v1/demo/correos'));
    const tokenDe = (para: string) =>
      correos.find((c) => c.para === para)!.enlace.replace('/activar/', '');
    const vigente = tokenDe('lorena.ibanez@demo.kore.test');
    const cuerpo = {
      token: vigente,
      contrasena: 'NuevaClave2027',
      aceptaAviso: true,
      aceptaAcuerdo: true,
    };
    const r = await firstValueFrom(http.post<SesionResponse>('/api/v1/auth/activar', cuerpo));
    expect(r.persona.estado).toBe('activo');
    expect(r.persona.avisoAceptadoEn).toBeTruthy();
    await expect(firstValueFrom(http.post('/api/v1/auth/activar', cuerpo))).rejects.toMatchObject({
      status: 409,
      error: { codigo: 'TOKEN_USADO' },
    });
    const vencida = tokenDe('martin.solis@demo.kore.test');
    await expect(
      firstValueFrom(http.get(`/api/v1/auth/invitaciones/${vencida}`)),
    ).rejects.toMatchObject({ status: 409, error: { codigo: 'TOKEN_VENCIDO' } });
  });

  it('restablece la contraseña una sola vez', async () => {
    await firstValueFrom(
      http.post('/api/v1/auth/recuperar', { correo: 'empleado@demo.kore.test' }),
    );
    const correos = await firstValueFrom(http.get<CorreoSimulado[]>('/api/v1/demo/correos'));
    const token = correos
      .find((c) => c.tipo === 'recuperacion')!
      .enlace.replace('/restablecer/', '');
    await firstValueFrom(
      http.post('/api/v1/auth/restablecer', { token, contrasena: 'OtraClave2027' }),
    );
    await expect(
      firstValueFrom(http.post('/api/v1/auth/restablecer', { token, contrasena: 'OtraClave2028' })),
    ).rejects.toMatchObject({ status: 409 });
    const r = await login('empleado@demo.kore.test', 'OtraClave2027');
    expect(r.persona.correo).toBe('empleado@demo.kore.test');
  });

  it('exige sesión en /auth/yo', async () => {
    await expect(firstValueFrom(http.get('/api/v1/auth/yo'))).rejects.toMatchObject({
      status: 401,
    });
  });
});
