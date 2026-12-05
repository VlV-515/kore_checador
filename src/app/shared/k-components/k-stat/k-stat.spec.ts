import { TestBed } from '@angular/core/testing';
import { KStat } from './k-stat';

describe('KStat', () => {
  it('muestra etiqueta, valor y detalle; en carga anuncia "Cargando"', async () => {
    const fixture = TestBed.createComponent(KStat);
    fixture.componentRef.setInput('label', 'Trabajado hoy');
    fixture.componentRef.setInput('valor', '07:05');
    fixture.componentRef.setInput('detalle', 'Sin comida');
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent).toContain('Trabajado hoy');
    expect(host.textContent).toContain('07:05');
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();
    expect(host.textContent).toContain('Cargando');
    expect(host.textContent).not.toContain('07:05');
  });
});
