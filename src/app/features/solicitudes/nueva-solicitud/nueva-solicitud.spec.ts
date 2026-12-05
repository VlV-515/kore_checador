import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NuevaSolicitud } from './nueva-solicitud';

interface Interno {
  formulario: {
    setValue(v: unknown): void;
    get(n: string): { errors: Record<string, unknown> | null } | null;
    invalid: boolean;
  };
  enviar(): void;
}

describe('NuevaSolicitud', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(NuevaSolicitud);
    fixture.componentRef.setInput('fecha', '2026-11-25');
    fixture.componentRef.setInput('abierto', true);
    fixture.detectChanges();
    return {
      fixture,
      c: fixture.componentInstance as unknown as Interno,
      http: TestBed.inject(HttpTestingController),
    };
  }

  it('no envía sin motivo suficiente', () => {
    const { c, http } = crear();
    c.formulario.setValue({ tipo: 'SALIDA', fecha: '2026-11-25', hora: '18:30', motivo: 'corto' });
    c.enviar();
    expect(c.formulario.invalid).toBe(true);
    http.expectNone('/api/v1/solicitudes');
  });

  it('envía la hora de México convertida a UTC y mapea el error de ts a la hora', () => {
    const { c, http } = crear();
    c.formulario.setValue({
      tipo: 'SALIDA',
      fecha: '2026-11-25',
      hora: '18:30',
      motivo: 'Olvidé registrar mi salida',
    });
    c.enviar();
    const req = http.expectOne('/api/v1/solicitudes');
    expect(req.request.body).toEqual({
      tipo: 'SALIDA',
      ts: '2026-11-26T00:30:00.000Z',
      motivo: 'Olvidé registrar mi salida',
    });
    req.flush(
      {
        codigo: 'VALIDACION',
        mensaje: 'Revisa los datos.',
        detalles: { ts: 'No puede ser futura.' },
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    expect(c.formulario.get('hora')?.errors).toBeTruthy();
  });
});
