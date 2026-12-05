import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Persona } from '../../../core/models';
import { ToastService } from '../../../shared/k-components';
import { USUARIOS_DEMO } from '../usuarios-demo';
import { BarraDemo } from './barra-demo';

const admin = { id: 'p-001', rol: 'admin', correo: 'admin@demo.kore.test' } as Persona;

describe('BarraDemo', () => {
  function crear(persona: Persona | null) {
    const auth = {
      persona: signal(persona),
      autenticado: () => !!persona,
      cerrarSesionLocal: vi.fn(),
      login: vi.fn(() => of({})),
      rutaInicio: () => '/checar',
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'checar', children: [] }]),
        { provide: AuthService, useValue: auth },
      ],
    });
    const fixture = TestBed.createComponent(BarraDemo);
    fixture.detectChanges();
    return {
      fixture,
      auth,
      http: TestBed.inject(HttpTestingController),
      el: fixture.nativeElement as HTMLElement,
      elegir: (valor: string) =>
        (fixture.componentInstance as unknown as { elegir(v: string): void }).elegir(valor),
      opciones: () =>
        (fixture.componentInstance as unknown as { opciones(): { valor: string }[] })
          .opciones()
          .map((o) => o.valor),
    };
  }

  it('sin sesión ofrece entrar con las cuentas demo, correo y reinicio, sin chat ni alterar', () => {
    const { el, opciones } = crear(null);
    expect(opciones()).toEqual(['admin', 'empleado', 'correo', 'reiniciar']);
    expect(el.textContent).not.toContain('Abrir chat');
  });

  it('como admin ofrece el chat, alterar y cambiar a la empleada demo', () => {
    const { el, opciones } = crear(admin);
    expect(opciones()).toEqual(['empleado', 'correo', 'alterar', 'reiniciar']);
    expect(el.textContent).toContain('Abrir chat');
  });

  it('cambiar de usuario entra con la cuenta demo sin cerrar antes la sesión actual', () => {
    const { auth, elegir } = crear(admin);
    elegir('empleado');
    expect(auth.cerrarSesionLocal).not.toHaveBeenCalled();
    expect(auth.login).toHaveBeenCalledWith({
      correo: USUARIOS_DEMO[1].correo,
      contrasena: USUARIOS_DEMO[1].contrasena,
    });
  });

  it('alterar checada llama al endpoint de demo y avisa qué cambió', async () => {
    const { fixture, http, elegir } = crear(admin);
    const info = vi.spyOn(TestBed.inject(ToastService), 'info');
    elegir('alterar');
    http.expectOne('/api/v1/demo/checadas/alterar').flush({
      checadaId: 'chk-1',
      personaId: 'p-003',
      nombre: 'Ana Lucía Torres Vega',
      tsAntes: '2026-11-20T15:00:00.000Z',
      tsDespues: '2026-11-20T15:07:00.000Z',
    });
    await fixture.whenStable();
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining('Ana Lucía Torres Vega'),
      'Checada alterada en la base',
    );
  });
});
