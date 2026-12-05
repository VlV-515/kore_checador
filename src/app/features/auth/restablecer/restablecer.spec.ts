import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, HttpAuthService } from '../../../core/auth/auth.service';
import { Restablecer } from './restablecer';

describe('Restablecer', () => {
  it('valida que las contraseñas coincidan', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
    const fixture = TestBed.createComponent(Restablecer);
    fixture.componentRef.setInput('token', 't1');
    await fixture.whenStable();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/recuperaciones/t1')
      .flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    const [a, b] = Array.from(
      fixture.nativeElement.querySelectorAll('input'),
    ) as HTMLInputElement[];
    a.value = 'ClaveNueva2027';
    a.dispatchEvent(new Event('input'));
    b.value = 'OtraDistinta27';
    b.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Las contraseñas no coinciden');
  });
});
