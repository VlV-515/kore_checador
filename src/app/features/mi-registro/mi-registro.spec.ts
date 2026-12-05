import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DiaRegistro, SemanaRegistro } from '../../core/models';
import { lunesDe, sumarDias } from '../../core/utils/fechas-mx';
import { ToastService } from '../../shared/k-components';
import { MiRegistro } from './mi-registro';

const anterior = sumarDias(lunesDe(Date.now()), -7);

function semana(parcial: Partial<SemanaRegistro> = {}): SemanaRegistro {
  const dias: DiaRegistro[] = Array.from({ length: 7 }, (_, i) => ({
    fecha: sumarDias(anterior, i),
    checadas: [],
    minutosTrabajados: i < 5 ? 540 : 0,
    minutosComida: 0,
    incompleta: i === 2,
    abierta: false,
    abiertaVencida: false,
  }));
  return {
    semana: anterior,
    dias,
    minutosTotales: 5 * 540,
    limiteMinutos: 46 * 60,
    cerrada: true,
    confirmacion: null,
    solicitudesPendientes: 0,
    puedeConfirmar: true,
    ...parcial,
  };
}

describe('MiRegistro', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(MiRegistro);
    fixture.componentRef.setInput('semana', anterior);
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }
  const url = `/api/v1/registro/semanas/${anterior}`;

  it('muestra el total contra el límite, los días y el aviso de día sin salida', async () => {
    const { fixture, http } = crear();
    fixture.detectChanges();
    http.expectOne(url).flush(semana({ minutosTotales: 47 * 60 }));
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('47:00');
    expect(texto).toContain('Sobre el límite por 01:00');
    expect(texto).toContain('Sin salida');
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeTruthy();
  });

  it('explica por qué no se puede confirmar con solicitudes pendientes', async () => {
    const { fixture, http } = crear();
    fixture.detectChanges();
    http.expectOne(url).flush(
      semana({
        puedeConfirmar: false,
        motivoNoConfirmable: 'SOLICITUDES_PENDIENTES',
        solicitudesPendientes: 1,
      }),
    );
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Tienes 1 solicitud pendiente en esta semana');
  });

  it('confirma la semana y recarga; un 409 se muestra con el mensaje del servidor', async () => {
    const { fixture, http } = crear();
    const toast = TestBed.inject(ToastService);
    const exito = vi.spyOn(toast, 'exito');
    const error = vi.spyOn(toast, 'error');
    fixture.detectChanges();
    http.expectOne(url).flush(semana());
    await fixture.whenStable();

    const componente = fixture.componentInstance as unknown as { confirmar(): void };
    componente.confirmar();
    http.expectOne({ url: `${url}/confirmacion`, method: 'POST' }).flush({
      id: 'cs-1',
      personaId: 'p-003',
      semana: anterior,
      confirmadaEn: new Date().toISOString(),
      minutosTotales: 2700,
    });
    fixture.detectChanges();
    http.expectOne(url).flush(semana());
    expect(exito).toHaveBeenCalled();

    componente.confirmar();
    http
      .expectOne(`${url}/confirmacion`)
      .flush(
        { codigo: 'YA_CONFIRMADA', mensaje: 'Esta semana ya está confirmada.' },
        { status: 409, statusText: 'Conflict' },
      );
    fixture.detectChanges();
    http.expectOne(url).flush(semana());
    expect(error).toHaveBeenCalledWith('Esta semana ya está confirmada.', 'No se confirmó');
  });

  it('al cambiar de semana cancela la anterior y no muestra sus datos', async () => {
    const { fixture, http } = crear();
    fixture.detectChanges();
    const vieja = http.expectOne(url);
    const otra = sumarDias(anterior, -7);
    fixture.componentRef.setInput('semana', otra);
    fixture.detectChanges();
    expect(vieja.cancelled).toBe(true);
    http
      .expectOne(`/api/v1/registro/semanas/${otra}`)
      .flush(semana({ semana: otra, minutosTotales: 600 }));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('10:00');
  });

  it('bloquea la confirmación con una jornada abierta y lo explica', async () => {
    const { fixture, http } = crear();
    fixture.detectChanges();
    http
      .expectOne(url)
      .flush(semana({ puedeConfirmar: false, motivoNoConfirmable: 'JORNADA_ABIERTA' }));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Tienes una jornada abierta');
  });
});
