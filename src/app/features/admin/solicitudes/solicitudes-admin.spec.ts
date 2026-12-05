import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Lista, Solicitud } from '../../../core/models';
import { SolicitudesAdmin } from './solicitudes-admin';

const solicitud: Solicitud = {
  id: 'sol-1',
  personaId: 'p-1',
  tipo: 'SALIDA',
  ts: '2026-12-01T00:30:00.000Z',
  motivo: 'Olvidé registrar mi salida.',
  estado: 'pendiente',
  creadaEn: '2026-12-01T15:00:00.000Z',
};

function lista(items: Solicitud[]): Lista<Solicitud> {
  return { items, total: items.length, pagina: 1, tamanoPagina: 10 };
}

describe('SolicitudesAdmin', () => {
  function crear(estado?: string) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(SolicitudesAdmin);
    if (estado) fixture.componentRef.setInput('estado', estado);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((r) => r.url === '/api/v1/personas')
      .flush({
        items: [
          {
            id: 'p-1',
            nombre: 'Ana Prueba',
            correo: 'ana@demo.kore.test',
            rol: 'empleado',
            areaId: 'a-scm',
            estado: 'activo',
            creadaEn: '2026-11-01T15:00:00.000Z',
          },
        ],
        total: 1,
        pagina: 1,
        tamanoPagina: 100,
      });
    http.expectOne('/api/v1/areas').flush({
      items: [{ id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro', activa: true }],
      total: 1,
      pagina: 1,
      tamanoPagina: 1,
    });
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('por defecto lista las pendientes con el nombre de la persona', async () => {
    const { fixture, http, el } = crear();
    const req = http.expectOne((r) => r.url === '/api/v1/solicitudes');
    expect(req.request.params.get('estado')).toBe('pendiente');
    req.flush(lista([solicitud]));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.textContent).toContain('Ana Prueba');
    expect(el.textContent).toContain('Checada faltante');
    expect(el.textContent).toContain('Revisar');
  });

  it('con ?estado=todas no filtra por estado', () => {
    const { http } = crear('todas');
    const req = http.expectOne((r) => r.url === '/api/v1/solicitudes');
    expect(req.request.params.has('estado')).toBe(false);
  });
});
