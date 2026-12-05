import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, HttpAuthService } from '../../core/auth/auth.service';
import { Persona } from '../../core/models';
import { Shell } from './shell';

function crear(rol: Persona['rol']) {
  sessionStorage.setItem('kore-checador.token', 'a.b.c');
  sessionStorage.setItem(
    'kore-checador.persona',
    JSON.stringify({
      id: 'p',
      nombre: 'Ana Torres',
      correo: 'a@demo.kore.test',
      rol,
      areaId: 'a',
      estado: 'activo',
      creadaEn: '',
    }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useClass: HttpAuthService },
    ],
  });
  return TestBed.createComponent(Shell);
}

describe('Shell', () => {
  afterEach(() => sessionStorage.clear());

  it('al empleado solo le muestra "Mi jornada"', async () => {
    const fixture = crear('empleado');
    await fixture.whenStable();
    const texto = fixture.nativeElement.querySelector('aside').textContent as string;
    expect(texto).toContain('Checar');
    expect(texto).not.toContain('Administración');
  });

  it('al admin le muestra la sección de administración', async () => {
    const fixture = crear('admin');
    await fixture.whenStable();
    const texto = fixture.nativeElement.querySelector('aside').textContent as string;
    expect(texto).toContain('Tablero');
    expect(texto).toContain('Bitácora');
  });
});
