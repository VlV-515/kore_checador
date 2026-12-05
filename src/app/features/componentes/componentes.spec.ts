import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Componentes } from './componentes';

describe('Componentes (galería)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('muestra las secciones y consulta /api/v1/salud', async () => {
    const fixture = TestBed.createComponent(Componentes);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/salud')
      .flush({ estado: 'ok', version: '1.0.0', modo: 'mock', ts: '2026-12-04T15:00:00.000Z' });
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    for (const seccion of ['k-button', 'k-input', 'k-card', 'k-modal', 'k-logo']) {
      expect(texto).toContain(seccion);
    }
    expect(texto).toContain('2026-12-04T15:00:00.000Z');
  });

  it('marca los errores al enviar el formulario vacío', async () => {
    const fixture = TestBed.createComponent(Componentes);
    await fixture.whenStable();
    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(
      2,
    );
  });
});
