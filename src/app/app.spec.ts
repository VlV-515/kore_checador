import { DeferBlockState, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { AuthService, HttpAuthService } from './core/auth/auth.service';
import { App } from './app';

describe('App', () => {
  it('monta el router y el contenedor de toasts', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('k-toast')).toBeTruthy();
  });

  it('la barra de demo solo existe con environment.demo', async () => {
    const original = environment.demo;
    try {
      for (const demo of [false, true]) {
        TestBed.resetTestingModule();
        environment.demo = demo;
        TestBed.configureTestingModule({
          imports: [App],
          providers: [
            provideRouter([]),
            provideHttpClient(),
            provideHttpClientTesting(),
            { provide: AuthService, useClass: HttpAuthService },
          ],
        });
        const fixture = TestBed.createComponent(App);
        await fixture.whenStable();
        // @defer (on idle): se fuerza a renderizar el bloque diferido.
        for (const bloque of await fixture.getDeferBlocks())
          await bloque.render(DeferBlockState.Complete);
        expect(!!fixture.nativeElement.querySelector('app-barra-demo')).toBe(demo);
      }
    } finally {
      environment.demo = original;
    }
  });
});
