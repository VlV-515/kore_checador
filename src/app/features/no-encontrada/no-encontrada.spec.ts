import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NoEncontrada } from './no-encontrada';

describe('NoEncontrada', () => {
  it('muestra el mensaje y un enlace al inicio', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NoEncontrada);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('no encontrada');
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/');
  });
});
