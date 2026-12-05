import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RegistrosPeriodo } from '../../../core/models';
import { Registros } from './registros';

const vacio = { items: [], total: 0, pagina: 1, tamanoPagina: 100 };

describe('Registros', () => {
  function crear(params: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Registros);
    for (const [k, v] of Object.entries(params)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne((r) => r.url === '/api/v1/personas').flush(vacio);
    http.expectOne('/api/v1/areas').flush(vacio);
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('consulta el periodo de la URL y muestra el resumen por persona', async () => {
    const { fixture, http, el } = crear({ desde: '2026-11-01', hasta: '2026-11-30' });
    const req = http.expectOne((r) => r.url === '/api/v1/registros');
    expect(req.request.params.get('desde')).toBe('2026-11-01');
    expect(req.request.params.get('hasta')).toBe('2026-11-30');
    expect(req.request.params.has('personaId')).toBe(false);
    const datos: RegistrosPeriodo = {
      desde: '2026-11-01',
      hasta: '2026-11-30',
      generadoEn: '2026-12-04T18:00:00.000Z',
      personas: [
        {
          personaId: 'p-1',
          nombre: 'Ana Prueba',
          correo: 'ana@demo.kore.test',
          areaId: 'a-scm',
          areaNombre: 'Cadena de suministro',
          estado: 'activo',
          minutosTotales: 600,
          dias: [],
          checadas: [],
          semanas: [
            {
              semana: '2026-11-02',
              confirmadaEn: '2026-11-09T16:00:00.000Z',
              minutosConfirmados: 600,
            },
          ],
          solicitudes: [],
        },
      ],
    };
    req.flush(datos);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.textContent).toContain('Ana Prueba');
    expect(el.textContent).toContain('10:00');
    expect(el.textContent).toContain('1 de 1');
  });

  it('no pide un periodo inválido y lo explica', async () => {
    const { fixture, http, el } = crear({ desde: '2026-12-01', hasta: '2026-11-01' });
    http.expectNone((r) => r.url === '/api/v1/registros');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('posterior');
  });
});
