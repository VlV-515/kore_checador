import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Configuracion } from '../../../core/models';
import { ToastService } from '../../../shared/k-components';
import { ConfiguracionPagina } from './configuracion';

const config: Configuracion = {
  limiteSemanalHoras: 46,
  alertaJornadaHoras: 12,
  alertaSemanaSinConfirmar: true,
  retencionAnios: 2,
};

describe('ConfiguracionPagina', () => {
  async function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ConfiguracionPagina);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/configuracion').flush(config);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const campo = (etiqueta: string) => {
      const label = [...el.querySelectorAll('label')].find((l) =>
        l.textContent?.includes(etiqueta),
      )!;
      return el.querySelector<HTMLInputElement>(`#${label.htmlFor}`)!;
    };
    const escribir = async (input: HTMLInputElement, valor: string) => {
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const guardar = async () => {
      el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, http, el, campo, escribir, guardar };
  }

  it('carga los valores y rechaza un límite de 60 sin llamar a la API', async () => {
    const { http, el, campo, escribir, guardar } = await crear();
    const limite = campo('Límite semanal');
    expect(limite.value).toBe('46');
    await escribir(limite, '60');
    await guardar();
    http.expectNone((r) => r.method === 'PUT');
    expect(el.textContent).toContain('El valor máximo es 48');
  });

  it('guarda un límite de 40 con PUT de la configuración completa', async () => {
    const { http, campo, escribir, guardar } = await crear();
    await escribir(campo('Límite semanal'), '40');
    await guardar();
    const req = http.expectOne((r) => r.method === 'PUT' && r.url === '/api/v1/configuracion');
    expect(req.request.body).toEqual({ ...config, limiteSemanalHoras: 40 });
    req.flush({ ...config, limiteSemanalHoras: 40 });
  });

  it('muestra el error del servidor en el campo', async () => {
    const { fixture, http, el, campo, escribir, guardar } = await crear();
    await escribir(campo('Conservar registros'), '3');
    await guardar();
    http
      .expectOne((r) => r.method === 'PUT')
      .flush(
        {
          codigo: 'VALIDACION',
          mensaje: 'Revisa los campos marcados.',
          detalles: { retencionAnios: 'Un número entero entre 2 y 10' },
        },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();
    expect(el.textContent).toContain('Un número entero entre 2 y 10');
  });

  it('guardar sin cambios avisa y no llama a la API; descartar regresa a lo guardado', async () => {
    const { fixture, http, el, campo, escribir, guardar } = await crear();
    const info = vi.spyOn(TestBed.inject(ToastService), 'info');
    await guardar();
    http.expectNone((r) => r.method === 'PUT');
    expect(info).toHaveBeenCalledWith('No hay cambios que guardar.');
    await escribir(campo('Límite semanal'), '30');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Descartar'))!.click();
    await fixture.whenStable();
    expect(campo('Límite semanal').value).toBe('46');
  });

  it('muestra el error de carga con reintento', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ConfiguracionPagina);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/configuracion').flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('No pudimos cargar la configuración.');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Intentar'))!.click();
    http.expectOne('/api/v1/configuracion').flush(config);
  });
});
