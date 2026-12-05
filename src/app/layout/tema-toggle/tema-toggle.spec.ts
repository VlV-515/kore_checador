import { TestBed } from '@angular/core/testing';
import { TemaToggle } from './tema-toggle';

describe('TemaToggle', () => {
  it('alterna el tema del documento al hacer clic', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const fixture = TestBed.createComponent(TemaToggle);
    await fixture.whenStable();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(boton.getAttribute('aria-label')).toBe('Cambiar a tema día');
    boton.click();
    await fixture.whenStable();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(boton.getAttribute('aria-label')).toBe('Cambiar a tema noche');
  });
});
