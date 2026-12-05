import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Checada } from '../../../core/models';
import { ToastService } from '../../../shared/k-components';
import { NuevaSolicitud } from './nueva-solicitud';

interface Interno {
  formulario: {
    setValue(v: unknown): void;
    get(n: string): { errors: Record<string, unknown> | null; setValue(v: unknown): void } | null;
    invalid: boolean;
  };
  enviar(): void;
}

describe('NuevaSolicitud', () => {
  function crear(checada: Checada | null = null) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(NuevaSolicitud);
    fixture.componentRef.setInput('fecha', '2026-11-25');
    fixture.componentRef.setInput('checada', checada);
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

  it('rechaza en el cliente una fecha futura', () => {
    const { c, http } = crear();
    c.formulario.setValue({
      tipo: 'SALIDA',
      fecha: '2999-01-01',
      hora: '10:00',
      motivo: 'Olvidé registrar mi salida',
    });
    c.enviar();
    expect(c.formulario.get('hora')?.errors).toMatchObject({ futura: true });
    http.expectNone('/api/v1/solicitudes');
  });

  it('corrige una checada concreta y avisa con toast un 409 sin campos', () => {
    const checada: Checada = {
      id: 'c-9',
      personaId: 'p-003',
      tipo: 'SALIDA',
      ts: '2026-11-26T00:10:00.000Z',
      ip: '203.0.113.10',
      userAgent: 'Prueba',
      origen: 'web',
      hash: 'a'.repeat(64),
      hashPrev: '0'.repeat(64),
    };
    const { c, http } = crear(checada);
    const error = vi.spyOn(TestBed.inject(ToastService), 'error');
    c.formulario.get('motivo')!.setValue('Salí más tarde de la junta');
    c.enviar();
    const req = http.expectOne('/api/v1/solicitudes');
    expect(req.request.body).toMatchObject({ tipo: 'SALIDA', checadaId: 'c-9' });
    req.flush(
      {
        codigo: 'SOLICITUD_DUPLICADA',
        mensaje: 'Ya hay una solicitud pendiente para esa checada.',
      },
      { status: 409, statusText: 'Conflict' },
    );
    expect(error).toHaveBeenCalledWith(
      'Ya hay una solicitud pendiente para esa checada.',
      'No se envió',
    );
  });
});
