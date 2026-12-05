import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BitacoraEntrada, Lista, VerificacionIntegridad } from '../../../core/models';
import { BitacoraPagina } from './bitacora';

const entrada: BitacoraEntrada = {
  id: 'bit-1',
  ts: '2026-12-04T18:00:00.000Z',
  actorId: 'p-1',
  actorNombre: 'Ana Prueba',
  accion: 'persona.actualizada',
  entidad: 'persona',
  entidadId: 'p-2',
  antes: { areaId: 'a-scm' },
  despues: { areaId: 'a-qa' },
};

function lista(items: BitacoraEntrada[]): Lista<BitacoraEntrada> {
  return { items, total: items.length, pagina: 1, tamanoPagina: 20 };
}

describe('BitacoraPagina', () => {
  async function crear(actor?: string) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(BitacoraPagina);
    if (actor) fixture.componentRef.setInput('actor', actor);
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
      items: [
        { id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro', activa: true },
        { id: 'a-qa', clave: 'QA', nombre: 'Calidad', activa: true },
      ],
      total: 2,
      pagina: 1,
      tamanoPagina: 2,
    });
    await fixture.whenStable();
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('lista las entradas con quién, acción y el cambio legible', async () => {
    const { fixture, http, el } = await crear();
    http.expectOne((r) => r.url === '/api/v1/bitacora').flush(lista([entrada]));
    await fixture.whenStable();
    expect(el.textContent).toContain('Ana Prueba');
    expect(el.textContent).toContain('Persona actualizada');
    expect(el.textContent).toContain('Área: Cadena de suministro → Calidad');
  });

  it('filtra por la persona del query param', async () => {
    const { http } = await crear('p-1');
    const req = http.expectOne((r) => r.url === '/api/v1/bitacora');
    expect(req.request.params.get('actorId')).toBe('p-1');
  });

  it('verificar integridad muestra la primera checada rota y recarga la bitácora', async () => {
    const { fixture, http, el } = await crear();
    http.expectOne((r) => r.url === '/api/v1/bitacora').flush(lista([entrada]));
    await fixture.whenStable();
    const boton = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Verificar integridad'),
    )!;
    boton.click();
    const resultado: VerificacionIntegridad = {
      verificadaEn: '2026-12-05T18:00:00.000Z',
      ok: false,
      personas: 20,
      checadas: 900,
      rotas: [
        {
          personaId: 'p-3',
          nombre: 'Ana Lucía Torres Vega',
          checadaId: 'chk-9',
          ts: '2026-11-20T15:00:00.000Z',
          posicion: 41,
          motivo: 'hash',
        },
      ],
    };
    http.expectOne('/api/v1/bitacora/verificacion').flush(resultado);
    await fixture.whenStable();
    expect(el.textContent).toContain('Una cadena rota');
    expect(el.textContent).toContain('Checada 41 de su cadena');
    expect(el.textContent).toContain('sus datos no corresponden a su hash');
    http.expectOne((r) => r.url === '/api/v1/bitacora').flush(lista([entrada]));
  });

  it('ignora un actor que no está en el catálogo', async () => {
    const { http } = await crear('p-inexistente');
    const reqs = http.match((r) => r.url === '/api/v1/bitacora');
    expect(reqs.at(-1)!.request.params.has('actorId')).toBe(false);
  });
});
