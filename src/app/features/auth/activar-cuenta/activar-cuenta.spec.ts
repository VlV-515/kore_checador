import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, HttpAuthService } from '../../../core/auth/auth.service';
import { ActivarCuenta } from './activar-cuenta';

describe('ActivarCuenta', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
  });

  it('rechaza una invitación usada con el mensaje del servidor', async () => {
    const fixture = TestBed.createComponent(ActivarCuenta);
    fixture.componentRef.setInput('token', 'abc');
    await fixture.whenStable();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/invitaciones/abc')
      .flush(
        { codigo: 'TOKEN_USADO', mensaje: 'Esta invitación ya se usó.' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'ya se usó',
    );
  });

  it('exige aceptar aviso y acuerdo antes de activar', async () => {
    const fixture = TestBed.createComponent(ActivarCuenta);
    fixture.componentRef.setInput('token', 'abc');
    await fixture.whenStable();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/invitaciones/abc').flush({
      nombre: 'Lorena',
      correo: 'l@demo.kore.test',
      areaNombre: 'QA',
      expiraEn: '2026-12-07T00:00:00.000Z',
    });
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Debes aceptar para continuar');
  });
});
