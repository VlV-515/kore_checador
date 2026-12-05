import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, HttpAuthService } from '../../../core/auth/auth.service';
import { Area, Lista, PersonaAdmin } from '../../../core/models';
import { Personas } from './personas';

const areas: Lista<Area> = {
  items: [{ id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro', activa: true }],
  total: 1,
  pagina: 1,
  tamanoPagina: 1,
};

function persona(parcial: Partial<PersonaAdmin>): PersonaAdmin {
  return {
    id: 'p-1',
    nombre: 'Ana Prueba',
    correo: 'ana@demo.kore.test',
    rol: 'empleado',
    areaId: 'a-scm',
    estado: 'activo',
    creadaEn: '2026-11-01T15:00:00.000Z',
    ...parcial,
  };
}

function lista(items: PersonaAdmin[], total = items.length): Lista<PersonaAdmin> {
  return { items, total, pagina: 1, tamanoPagina: 10 };
}

describe('Personas', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
    const fixture = TestBed.createComponent(Personas);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/areas').flush(areas);
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('lista personas con su área, estado e invitación', async () => {
    const { fixture, http, el } = crear();
    const req = http.expectOne((r) => r.url === '/api/v1/personas');
    expect(req.request.params.get('orden')).toBe('nombre');
    expect(req.request.params.get('tamanoPagina')).toBe('10');
    req.flush(
      lista([
        persona({}),
        persona({
          id: 'p-2',
          nombre: 'Beto Invitado',
          correo: 'beto@demo.kore.test',
          estado: 'invitado',
          invitacion: {
            id: 'inv-1',
            estado: 'vencida',
            creadaEn: '2026-11-01T15:00:00.000Z',
            expiraEn: '2026-11-04T15:00:00.000Z',
          },
        }),
      ]),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    const texto = el.textContent ?? '';
    expect(texto).toContain('Ana Prueba');
    expect(texto).toContain('Cadena de suministro');
    expect(texto).toContain('Invitación vencida');
    expect(texto).toContain('1–2 de 2');
  });

  it('ordenar manda el orden descendente y vuelve a la página 1', async () => {
    const { fixture, http } = crear();
    http.expectOne((r) => r.url === '/api/v1/personas').flush(lista([persona({})], 25));
    fixture.detectChanges();
    await fixture.whenStable();
    (fixture.componentInstance as unknown as { pagina: { set(n: number): void } }).pagina.set(3);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === '/api/v1/personas' && r.params.get('pagina') === '3')
      .flush(lista([persona({})], 25));
    (
      fixture.componentInstance as unknown as {
        ordenar(o: { clave: string; direccion: 'asc' | 'desc' }): void;
      }
    ).ordenar({ clave: 'area', direccion: 'desc' });
    fixture.detectChanges();
    const req = http.expectOne((r) => r.url === '/api/v1/personas');
    expect(req.request.params.get('orden')).toBe('-area');
    expect(req.request.params.get('pagina')).toBe('1');
  });

  it('muestra error con reintento si la lista falla', async () => {
    const { fixture, http, el } = crear();
    http
      .expectOne((r) => r.url === '/api/v1/personas')
      .flush({ codigo: 'X', mensaje: 'x' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'No pudimos cargar las personas',
    );
  });

  it('no ofrece darse de baja en la propia fila', () => {
    const { fixture } = crear();
    const c = fixture.componentInstance as unknown as {
      esYo(p: PersonaAdmin): boolean;
      acciones(p: PersonaAdmin): { valor: string }[];
    };
    vi.spyOn(c, 'esYo').mockReturnValue(true);
    expect(c.acciones(persona({})).map((a) => a.valor)).toEqual(['editar']);
    (c.esYo as unknown as { mockReturnValue(v: boolean): void }).mockReturnValue(false);
    expect(c.acciones(persona({})).map((a) => a.valor)).toEqual(['editar', 'baja']);
  });

  it('confirmar la baja llama al servidor y recarga la lista', async () => {
    const { fixture, http } = crear();
    http.expectOne((r) => r.url === '/api/v1/personas').flush(lista([persona({ id: 'p-9' })]));
    const c = fixture.componentInstance as unknown as {
      alElegir(p: PersonaAdmin, a: string): void;
      confirmar(): void;
    };
    c.alElegir(persona({ id: 'p-9' }), 'baja');
    c.confirmar();
    const req = http.expectOne('/api/v1/personas/p-9/baja');
    expect(req.request.method).toBe('POST');
    req.flush(persona({ id: 'p-9', estado: 'baja' }));
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/v1/personas').flush(lista([]));
  });
});
