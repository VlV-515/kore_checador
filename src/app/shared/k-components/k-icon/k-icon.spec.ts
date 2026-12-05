import { TestBed } from '@angular/core/testing';
import { KIcon } from './k-icon';

describe('KIcon', () => {
  it('dibuja los paths del ícono y es decorativo por defecto', async () => {
    const fixture = TestBed.createComponent(KIcon);
    fixture.componentRef.setInput('name', 'check');
    await fixture.whenStable();
    const svg: SVGElement = fixture.nativeElement.querySelector('svg');
    expect(svg.querySelectorAll('path').length).toBe(1);
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('se anuncia como imagen cuando tiene etiqueta', async () => {
    const fixture = TestBed.createComponent(KIcon);
    fixture.componentRef.setInput('name', 'sun');
    fixture.componentRef.setInput('etiqueta', 'Tema día');
    await fixture.whenStable();
    const svg: SVGElement = fixture.nativeElement.querySelector('svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Tema día');
  });
});
