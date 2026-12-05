import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, HttpAuthService } from '../auth/auth.service';
import { tokenInterceptor } from '../auth/token.interceptor';
import { ToastService } from '../../shared/k-components/k-toast/toast.service';
import { sinManejo401 } from './contexto-http';
import { errorInterceptor } from './error.interceptor';

describe('interceptores', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let toast: ToastService;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem('kore-checador.token', 'a.b.c');
    sessionStorage.setItem(
      'kore-checador.persona',
      JSON.stringify({ id: 'p', nombre: 'Ana', correo: 'a@demo.kore.test', rol: 'empleado' }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    toast = TestBed.inject(ToastService);
  });

  afterEach(() => sessionStorage.clear());

  it('agrega el Bearer solo a la API propia', () => {
    http.get('/api/v1/salud').subscribe();
    http.get('https://otro.example/api/v1/salud').subscribe();
    expect(backend.expectOne('/api/v1/salud').request.headers.get('Authorization')).toBe(
      'Bearer a.b.c',
    );
    expect(
      backend.expectOne('https://otro.example/api/v1/salud').request.headers.has('Authorization'),
    ).toBe(false);
  });

  it('un 401 de una ruta privada cierra la sesión y manda al login con volver', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const aviso = vi.spyOn(toast, 'aviso');
    http.get('/api/v1/checadas').subscribe({ error: () => undefined });
    http.get('/api/v1/checadas/hoy').subscribe({ error: () => undefined });
    backend.expectOne('/api/v1/checadas').flush(null, { status: 401, statusText: 'No' });
    backend.expectOne('/api/v1/checadas/hoy').flush(null, { status: 401, statusText: 'No' });
    expect(TestBed.inject(AuthService).autenticado()).toBe(false);
    expect(aviso).toHaveBeenCalledTimes(1);
    expect(navegar).toHaveBeenCalledTimes(1);
    expect(navegar.mock.calls[0][1]?.queryParams).toEqual({ volver: '/' });
  });

  it('un 401 marcado con sinManejo401 no cierra la sesión', () => {
    http.post('/api/v1/auth/login', {}, { context: sinManejo401() }).subscribe({
      error: () => undefined,
    });
    backend.expectOne('/api/v1/auth/login').flush(null, { status: 401, statusText: 'No' });
    expect(TestBed.inject(AuthService).autenticado()).toBe(true);
  });

  it('403 y 5xx muestran un toast de error', () => {
    const error = vi.spyOn(toast, 'error');
    http.get('/api/v1/a').subscribe({ error: () => undefined });
    http.get('/api/v1/b').subscribe({ error: () => undefined });
    backend
      .expectOne('/api/v1/a')
      .flush({ codigo: 'SIN_PERMISO', mensaje: 'Sin permiso.' }, { status: 403, statusText: 'No' });
    backend.expectOne('/api/v1/b').flush(null, { status: 500, statusText: 'Error' });
    expect(error).toHaveBeenCalledTimes(2);
    expect(error.mock.calls[0][0]).toBe('Sin permiso.');
  });
});
