import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Solicitud } from '../../../core/models';
import { RevisarSolicitud } from './revisar-solicitud';

const solicitud: Solicitud = {
  id: 'sol-1',
  personaId: 'p-1',
  tipo: 'SALIDA',
  ts: '2026-12-01T00:30:00.000Z',
  motivo: 'Olvidé registrar mi salida.',
  estado: 'pendiente',
  creadaEn: '2026-12-01T15:00:00.000Z',
  checadaId: 'chk-1',
};

describe('RevisarSolicitud', () => {
  async function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(RevisarSolicitud);
    fixture.componentRef.setInput('solicitud', solicitud);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/checadas/chk-1').flush({
      id: 'chk-1',
      personaId: 'p-1',
      tipo: 'SALIDA',
      ts: '2026-12-01T00:00:00.000Z',
      ip: '203.0.113.5',
      userAgent: 'x',
      origen: 'web',
      hash: 'a',
      hashPrev: 'b',
    });
    const c = fixture.componentInstance as unknown as {
      aprobar(): void;
      rechazar(): void;
      comentario: { setValue(v: string): void; hasError(e: string): boolean };
    };
    return { fixture, http, c };
  }

  it('rechazar sin comentario no envía y marca el campo', async () => {
    const { fixture, http, c } = await crear();
    c.rechazar();
    http.expectNone('/api/v1/solicitudes/sol-1/rechazar');
    expect(c.comentario.hasError('required')).toBe(true);
    c.comentario.setValue('No coincide con el calendario.');
    c.rechazar();
    const req = http.expectOne('/api/v1/solicitudes/sol-1/rechazar');
    expect(req.request.body).toEqual({ comentario: 'No coincide con el calendario.' });
    req.flush({ ...solicitud, estado: 'rechazada' });
    expect(fixture.componentInstance.abierto()).toBe(false);
  });

  it('aprobar envía la petición sin exigir comentario', async () => {
    const { fixture, http, c } = await crear();
    const resueltas: Solicitud[] = [];
    fixture.componentInstance.resuelta.subscribe((s) => resueltas.push(s));
    c.aprobar();
    const req = http.expectOne('/api/v1/solicitudes/sol-1/aprobar');
    expect(req.request.body).toEqual({ comentario: undefined });
    req.flush({ ...solicitud, estado: 'aprobada', checadaCreadaId: 'chk-2' });
    expect(resueltas[0].estado).toBe('aprobada');
  });
});
