import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Lista, Solicitud } from '../../../core/models';
import { MisSolicitudes } from './mis-solicitudes';

const rechazada: Solicitud = {
  id: 's-1',
  personaId: 'p-012',
  tipo: 'SALIDA',
  ts: '2026-11-20T00:30:00.000Z',
  motivo: 'Olvidé registrar mi salida',
  estado: 'rechazada',
  creadaEn: '2026-11-20T15:00:00.000Z',
  resueltaEn: '2026-11-21T15:00:00.000Z',
  resueltaPor: 'p-001',
  comentario: 'Las cámaras muestran otra hora.',
};

function lista(items: Solicitud[]): Lista<Solicitud> {
  return { items, total: items.length, pagina: 1, tamanoPagina: 100 };
}

describe('MisSolicitudes', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(MisSolicitudes);
    fixture.detectChanges();
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }

  it('lista las solicitudes con su estado y el comentario del rechazo', async () => {
    const { fixture, http } = crear();
    http.expectOne((r) => r.url === '/api/v1/solicitudes').flush(lista([rechazada]));
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Rechazada');
    expect(texto).toContain('Las cámaras muestran otra hora.');
  });

  it('muestra el estado vacío', async () => {
    const { fixture, http } = crear();
    http.expectOne((r) => r.url === '/api/v1/solicitudes').flush(lista([]));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Aún no has enviado solicitudes');
  });

  it('filtra por estado en el servidor', async () => {
    const { fixture, http } = crear();
    http.expectOne((r) => r.url === '/api/v1/solicitudes').flush(lista([]));
    await fixture.whenStable();
    (fixture.componentInstance as unknown as { cambiarFiltro(v: unknown): void }).cambiarFiltro(
      'pendiente',
    );
    fixture.detectChanges();
    const req = http.expectOne((r) => r.url === '/api/v1/solicitudes');
    expect(req.request.params.get('estado')).toBe('pendiente');
    req.flush(lista([]));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No tienes solicitudes pendientes.');
  });

  it('pagina con "Ver más" y conserva las anteriores', async () => {
    const { fixture, http } = crear();
    const otra = { ...rechazada, id: 's-2' };
    http
      .expectOne((r) => r.url === '/api/v1/solicitudes')
      .flush({ items: [rechazada], total: 2, pagina: 1, tamanoPagina: 20 });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Ver más (1)');
    (fixture.componentInstance as unknown as { verMas(): void }).verMas();
    fixture.detectChanges();
    const req = http.expectOne((r) => r.url === '/api/v1/solicitudes');
    expect(req.request.params.get('pagina')).toBe('2');
    req.flush({ items: [otra], total: 2, pagina: 2, tamanoPagina: 20 });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('li.rounded-k').length).toBe(2);
    expect(fixture.nativeElement.textContent).not.toContain('Ver más');
  });
});
