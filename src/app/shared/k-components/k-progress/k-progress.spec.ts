import { TestBed } from '@angular/core/testing';
import { KProgress } from './k-progress';

describe('KProgress', () => {
  it('expone el valor accesible y topa la barra al 100 %', async () => {
    const fixture = TestBed.createComponent(KProgress);
    fixture.componentRef.setInput('valor', 50);
    fixture.componentRef.setInput('max', 46);
    fixture.componentRef.setInput('etiqueta', 'Horas de la semana');
    fixture.componentRef.setInput('textoValor', '50 h de 46 h');
    await fixture.whenStable();
    const barra = (fixture.nativeElement as HTMLElement).querySelector('[role="progressbar"]')!;
    expect(barra.getAttribute('aria-valuetext')).toBe('50 h de 46 h');
    expect(barra.getAttribute('aria-valuenow')).toBe('46');
    expect((barra.firstElementChild as HTMLElement).style.width).toBe('100%');
  });
});
