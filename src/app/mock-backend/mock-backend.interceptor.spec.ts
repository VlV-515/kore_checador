import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Salud } from '../core/models';
import { mockBackendInterceptor } from './mock-backend.interceptor';
import { resolverRuta } from './router';

describe('mockBackendInterceptor', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
  });

  it('responde GET /api/v1/salud desde el handler', async () => {
    const http = TestBed.inject(HttpClient);
    const salud = await firstValueFrom(http.get<Salud>('/api/v1/salud'));
    expect(salud.estado).toBe('ok');
    expect(salud.modo).toBe('mock');
    expect(new Date(salud.ts).toISOString()).toBe(salud.ts);
  });

  it('responde 404 con cuerpo ApiError para rutas inexistentes', async () => {
    const http = TestBed.inject(HttpClient);
    await expect(firstValueFrom(http.get('/api/v1/no-existe'))).rejects.toMatchObject({
      status: 404,
      error: { codigo: 'NO_ENCONTRADO' },
    });
  });
});

describe('resolverRuta', () => {
  it('distingue ruta inexistente de método no permitido', () => {
    expect(resolverRuta('POST', '/salud')).toBe('metodo-no-permitido');
    expect(resolverRuta('GET', '/nada')).toBeNull();
  });

  it('extrae parámetros de la ruta', () => {
    const rutas = [
      {
        metodo: 'GET' as const,
        patron: '/personas/:id',
        handler: () => ({ status: 200 as const }),
      },
    ];
    const r = resolverRuta('GET', '/personas/p-7', rutas);
    expect(r).toMatchObject({ params: { id: 'p-7' } });
  });
});
