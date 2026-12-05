import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PublicLayout } from './public-layout';

describe('PublicLayout', () => {
  it('muestra la marca, el toggle de tema y el enlace para saltar al contenido', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PublicLayout);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Kore');
    expect(el.querySelector('app-tema-toggle')).toBeTruthy();
    expect(el.querySelector('a[href="#contenido"]')).toBeTruthy();
  });
});
