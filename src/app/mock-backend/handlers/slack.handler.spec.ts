import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { JornadaHoy, RespuestaSlack, SesionResponse } from '../../core/models';
import { verificarCadena } from '../checadas';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('slack.handler', () => {
  let http: HttpClient;
  let headers: HttpHeaders;

  const enviar = (texto: string) =>
    firstValueFrom(http.post<RespuestaSlack>('/api/v1/slack/comandos', { texto }, { headers }));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    // La empleada demo empieza fuera de jornada; se quitan sus checadas de hoy por si la semilla las trae.
    const r = await firstValueFrom(
      http.post<SesionResponse>('/api/v1/auth/login', {
        correo: 'empleado@demo.kore.test',
        contrasena: 'KoreDemo2027',
      }),
    );
    headers = new HttpHeaders({ Authorization: `Bearer ${r.token}` });
  });

  it('/checar entrada, comida (dos veces) y salida registran con origen slack', async () => {
    const entrada = await enviar('/checar entrada');
    expect(entrada.tipo).toBe('ok');
    expect(entrada.checada).toMatchObject({ tipo: 'ENTRADA', origen: 'slack' });
    expect(entrada.estado).toBe('en_jornada');
    expect((await enviar('/checar comida')).checada?.tipo).toBe('INICIO_COMIDA');
    expect((await enviar('/Checar  COMIDA')).checada?.tipo).toBe('FIN_COMIDA');
    const salida = await enviar('/checar salida');
    expect(salida.checada?.tipo).toBe('SALIDA');
    expect(salida.estado).toBe('fuera');
    expect(await verificarCadena(db.checadasDe('p-003'))).toBe(true);
    const hoy = await firstValueFrom(http.get<JornadaHoy>('/api/v1/checadas/hoy', { headers }));
    expect(hoy.checadas.filter((c) => c.origen === 'slack')).toHaveLength(4);
    expect(db.bitacora.at(-1)).toMatchObject({
      accion: 'checada.registrada',
      despues: expect.objectContaining({ origen: 'slack' }),
    });
  });

  it('estado responde sin registrar y los comandos inválidos explican la ayuda', async () => {
    const total = db.checadas.length;
    const estado = await enviar('/checar estado');
    expect(estado.tipo).toBe('info');
    expect(estado.texto).toContain('Estás fuera de jornada');
    for (const texto of ['/checar algo', '/fichar entrada', 'hola', '/checar entrada ya']) {
      const r = await enviar(texto);
      expect(r.tipo).toBe('error');
      expect(r.texto).toContain('/checar entrada');
    }
    expect(db.checadas.length).toBe(total);
  });

  it('una secuencia inválida responde 200 con el motivo, y un texto vacío da 422', async () => {
    const r = await enviar('/checar salida');
    expect(r.tipo).toBe('error');
    expect(r.texto).toContain('sin una ENTRADA');
    await expect(enviar('   ')).rejects.toMatchObject({ status: 422 });
  });

  it('dos "comida" simultáneos resuelven el tipo en la cola: inicio y fin, sin bifurcar la cadena', async () => {
    await enviar('/checar entrada');
    const [a, b] = await Promise.all([enviar('/checar comida'), enviar('/checar comida')]);
    expect([a.checada?.tipo, b.checada?.tipo].sort()).toEqual(['FIN_COMIDA', 'INICIO_COMIDA']);
    expect(await verificarCadena(db.checadasDe('p-003'))).toBe(true);
  });

  it('no confunde opciones con propiedades heredadas del objeto', async () => {
    const total = db.checadas.length;
    for (const texto of ['/checar constructor', '/checar tostring', '/checar __proto__']) {
      expect((await enviar(texto)).tipo).toBe('error');
    }
    expect(db.checadas.length).toBe(total);
  });
});
