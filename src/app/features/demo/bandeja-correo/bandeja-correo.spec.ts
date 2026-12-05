import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BandejaCorreo } from './bandeja-correo';

describe('BandejaCorreo', () => {
  it('lista los correos simulados al abrir', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(BandejaCorreo);
    await fixture.whenStable();
    fixture.componentInstance.abrir();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/demo/correos')
      .flush({
        items: [
          {
            id: 'c1',
            tipo: 'invitacion',
            para: 'l@demo.kore.test',
            asunto: 'Te invitaron a Kore Checador',
            cuerpo: 'Hola',
            enlace: '/activar/x',
            enviadoEn: '2026-12-04T15:00:00.000Z',
          },
        ],
        total: 1,
        pagina: 1,
        tamanoPagina: 1,
      });
    await fixture.whenStable();
    expect(document.body.textContent).toContain('Te invitaron a Kore Checador');
  });
});
