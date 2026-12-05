import { TestBed } from '@angular/core/testing';
import { KAvatar } from './k-avatar';

describe('KAvatar', () => {
  it('muestra dos iniciales y es decorativo por defecto', async () => {
    const fixture = TestBed.createComponent(KAvatar);
    fixture.componentRef.setInput('nombre', 'Ana Lucía Torres');
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent?.trim()).toBe('AL');
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });
});
