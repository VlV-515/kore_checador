import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../shared/k-components';
import { BarraDemo } from './barra-demo';

describe('BarraDemo', () => {
  function crear(conSesion: boolean) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { persona: signal(conSesion ? { id: 'p-1' } : null) } },
      ],
    });
    const fixture = TestBed.createComponent(BarraDemo);
    fixture.detectChanges();
    return {
      fixture,
      http: TestBed.inject(HttpTestingController),
      el: fixture.nativeElement as HTMLElement,
    };
  }

  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto));

  it('sin sesión solo ofrece el correo demo', () => {
    const { el } = crear(false);
    expect(boton(el, 'Correo demo')).toBeTruthy();
    expect(boton(el, 'Alterar checada')).toBeUndefined();
  });

  it('alterar checada llama al endpoint de demo y avisa qué cambió', async () => {
    const { fixture, http, el } = crear(true);
    const info = vi.spyOn(TestBed.inject(ToastService), 'info');
    boton(el, 'Alterar checada')!.click();
    http.expectOne('/api/v1/demo/checadas/alterar').flush({
      checadaId: 'chk-1',
      personaId: 'p-3',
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
