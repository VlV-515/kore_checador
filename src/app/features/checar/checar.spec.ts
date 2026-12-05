import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Checada, JornadaHoy } from '../../core/models';
import { Checar } from './checar';

const entrada: Checada = {
  id: 'c1',
  personaId: 'p-003',
  tipo: 'ENTRADA',
  ts: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  ip: '203.0.113.10',
  userAgent: 'Prueba',
  origen: 'web',
  hash: 'a'.repeat(64),
  hashPrev: '0'.repeat(64),
};

function jornada(parcial: Partial<JornadaHoy>): JornadaHoy {
  return {
    estado: 'fuera',
    permitidas: ['ENTRADA'],
    checadas: [],
    minutosTrabajados: 0,
    minutosComida: 0,
    ahora: new Date().toISOString(),
    ...parcial,
  };
}

describe('Checar', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Checar);
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }

  it('fuera de jornada ofrece solo "Registrar entrada" y el estado vacío', async () => {
    const { fixture, http } = crear();
    http.expectOne('/api/v1/checadas/hoy').flush(jornada({}));
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Registrar entrada');
    expect(texto).not.toContain('Registrar salida');
    expect(texto).toContain('Aún no registras checadas hoy.');
  });

  it('en jornada ofrece comida y salida, y cuenta las horas desde la entrada', async () => {
    const { fixture, http } = crear();
    http
      .expectOne('/api/v1/checadas/hoy')
      .flush(
        jornada({
          estado: 'en_jornada',
          permitidas: ['INICIO_COMIDA', 'SALIDA'],
          checadas: [entrada],
        }),
      );
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Iniciar comida');
    expect(texto).toContain('Registrar salida');
    expect(texto).toContain('02:00');
  });

  it('envía solo el tipo al registrar y recarga el estado', async () => {
    const { fixture, http } = crear();
    http.expectOne('/api/v1/checadas/hoy').flush(jornada({}));
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('k-button button')!
      .click();
    const req = http.expectOne('/api/v1/checadas');
    expect(req.request.body).toEqual({ tipo: 'ENTRADA' });
    req.flush(entrada);
    http
      .expectOne('/api/v1/checadas/hoy')
      .flush(
        jornada({
          estado: 'en_jornada',
          permitidas: ['INICIO_COMIDA', 'SALIDA'],
          checadas: [entrada],
        }),
      );
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('En jornada');
  });
});
