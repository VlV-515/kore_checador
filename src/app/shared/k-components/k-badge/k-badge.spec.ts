import { TestBed } from '@angular/core/testing';
import { KBadge } from './k-badge';

describe('KBadge', () => {
  it('muestra el texto con el tono pedido', async () => {
    const fixture = TestBed.createComponent(KBadge);
    fixture.componentRef.setInput('label', 'En jornada');
    fixture.componentRef.setInput('tono', 'info');
    fixture.componentRef.setInput('punto', true);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent?.trim()).toBe('En jornada');
    expect(host.className).toContain('text-info');
    expect(host.querySelector('span.rounded-full')).toBeTruthy();
  });
});
