import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Persona } from '../models';
import { authGuard } from './auth.guard';
import { AuthService, HttpAuthService } from './auth.service';
import { roleGuard } from './role.guard';

const empleado: Persona = {
  id: 'p-003',
  nombre: 'Ana',
  correo: 'empleado@demo.kore.test',
  rol: 'empleado',
  areaId: 'a-scm',
  estado: 'activo',
  creadaEn: '2026-10-01T00:00:00.000Z',
};

describe('guards', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
  });

  const ejecutar = (guard: typeof authGuard, url = '/admin') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  it('authGuard manda al login con la ruta de regreso si no hay sesión', () => {
    const r = ejecutar(authGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/login?volver=%2Fadmin');
  });

  it('roleGuard impide al empleado entrar a admin y lo manda a /checar', () => {
    sessionStorage.setItem('kore-checador.token', 'x.y.z');
    sessionStorage.setItem('kore-checador.persona', JSON.stringify(empleado));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
    const r = ejecutar(roleGuard('admin')) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/checar');
  });
});
