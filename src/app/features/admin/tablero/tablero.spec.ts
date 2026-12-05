import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Lista, Area, Tablero as DatosTablero } from '../../../core/models';
import { Tablero } from './tablero';

const areas: Lista<Area> = {
  items: [{ id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro (SCM)', activa: true }],
  total: 1,
  pagina: 1,
  tamanoPagina: 1,
};

function datos(parcial: Partial<DatosTablero> = {}): DatosTablero {
  return {
    ahora: new Date().toISOString(),
    semana: '2026-11-30',
    areaId: null,
    limiteMinutos: 2760,
    alertaJornadaHoras: 12,
    kpis: {
      personas: 2,
      enJornada: 1,
      enComida: 0,
      fuera: 1,
      jornadasSinSalida: 0,
      asistieronHoy: 1,
      minutosHoy: 120,
      minutosSemana: 3000,
      sobreLimite: 1,
      solicitudesPendientes: 0,
      semanaAnteriorSinConfirmar: 0,
    },
    personas: [
      {
        id: 'p-1',
        nombre: 'Ana Prueba',
        areaId: 'a-scm',
        estado: 'fuera',
        minutosHoy: 0,
        minutosSemana: 0,
        jornadaVencida: false,
      },
      {
        id: 'p-2',
        nombre: 'Beto Prueba',
        areaId: 'a-scm',
        estado: 'en_jornada',
        desde: new Date().toISOString(),
        minutosHoy: 120,
        minutosSemana: 3000,
        jornadaVencida: false,
      },
    ],
    alertas: [
      {
        id: 'SOBRE_LIMITE-p-2',
        tipo: 'SOBRE_LIMITE',
        personaId: 'p-2',
        nombre: 'Beto Prueba',
        mensaje: 'Lleva 50 h esta semana (límite 46 h).',
      },
    ],
    ...parcial,
  };
}

describe('Tablero', () => {
  function crear(area?: string) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Tablero);
    if (area) fixture.componentRef.setInput('area', area);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/areas').flush(areas);
    return { fixture, http };
  }

  it('muestra KPIs, alertas con link y personas en jornada primero', async () => {
    const { fixture, http } = crear();
    http.expectOne('/api/v1/tablero').flush(datos());
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('1 de 2');
    expect(el.textContent).toContain('Sobre el límite');
    const enlace = el.querySelector<HTMLAnchorElement>('a[href*="persona=p-2"]');
    expect(enlace).toBeTruthy();
    const nombres = [...el.querySelectorAll('li button .truncate')].map((n) =>
      n.textContent?.trim(),
    );
    expect(nombres).toEqual(['Beto Prueba', 'Ana Prueba']);
  });

  it('filtra por área en el servidor y muestra el vacío', async () => {
    const { fixture, http } = crear('a-mkt');
    const req = http.expectOne((r) => r.url === '/api/v1/tablero');
    expect(req.request.params.get('areaId')).toBe('a-mkt');
    req.flush(
      datos({
        areaId: 'a-mkt',
        personas: [],
        alertas: [],
        kpis: { ...datos().kpis, personas: 0, enJornada: 0, fuera: 0, asistieronHoy: 0 },
      }),
    );
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No hay personas activas en esta área.');
    expect(fixture.nativeElement.textContent).toContain('Sin alertas por ahora.');
  });

  it('al fallar una actualización conserva los datos y lo avisa', async () => {
    const { fixture, http } = crear();
    http.expectOne('/api/v1/tablero').flush(datos());
    await fixture.whenStable();
    (fixture.componentInstance as unknown as { actualizar(): void }).actualizar();
    fixture.detectChanges();
    http
      .expectOne('/api/v1/tablero')
      .flush({ codigo: 'ERROR', mensaje: 'x' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('No pudimos actualizar el tablero');
    expect(texto).toContain('Beto Prueba');
  });

  it('si la carga inicial falla ofrece reintentar', async () => {
    const { fixture, http } = crear();
    http
      .expectOne('/api/v1/tablero')
      .flush({ codigo: 'ERROR', mensaje: 'x' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar el tablero.');
    (fixture.componentInstance as unknown as { actualizar(): void }).actualizar();
    fixture.detectChanges();
    http.expectOne('/api/v1/tablero').flush(datos());
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Beto Prueba');
  });

  it('un área que no existe vuelve a todas las áreas', async () => {
    const { fixture, http } = crear('a-nada');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    http
      .expectOne((r) => r.url === '/api/v1/tablero')
      .flush(
        { codigo: 'VALIDACION', mensaje: 'x', detalles: { areaId: 'Área no válida' } },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { area: null } }),
    );
  });

  it('se actualiza al volver a la pestaña', async () => {
    const { fixture, http } = crear();
    http.expectOne('/api/v1/tablero').flush(datos());
    await fixture.whenStable();
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    http.expectOne('/api/v1/tablero').flush(datos());
  });

  it('?persona= abre el detalle de la persona', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Tablero);
    fixture.componentRef.setInput('persona', 'p-2');
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/areas').flush(areas);
    http.expectOne('/api/v1/tablero').flush(datos());
    await fixture.whenStable();
    const drawer = document.body.textContent ?? '';
    expect(drawer).toContain('Semana en curso');
    expect(drawer).toContain('Lleva 50 h esta semana');
  });
});
