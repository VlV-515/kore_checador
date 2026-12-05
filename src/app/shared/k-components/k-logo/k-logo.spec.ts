import { TestBed } from '@angular/core/testing';
import { KLogo } from './k-logo';

describe('KLogo', () => {
  it('pinta el cubo con máscara y conserva la proporción', async () => {
    const fixture = TestBed.createComponent(KLogo);
    fixture.componentRef.setInput('alto', 48);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('Kore');
    expect(host.style.height).toBe('48px');
    expect(parseFloat(host.style.width)).toBeCloseTo(48 * (222 / 240), 1);
    const mascara = host.querySelector('.k-logo-mascara') as HTMLElement;
    expect(mascara.style.maskImage || mascara.getAttribute('style')).toContain('logo.png');
  });
});
