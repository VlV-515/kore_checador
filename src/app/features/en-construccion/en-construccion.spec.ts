import { TestBed } from '@angular/core/testing';
import { EnConstruccion } from './en-construccion';

describe('EnConstruccion', () => {
  it('muestra el título y la entrega', async () => {
    const fixture = TestBed.createComponent(EnConstruccion);
    fixture.componentRef.setInput('titulo', 'Tablero');
    fixture.componentRef.setInput('entrega', 4);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Tablero');
    expect(fixture.nativeElement.textContent).toContain('Entrega 4');
  });
});
