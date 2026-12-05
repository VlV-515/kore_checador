import { TestBed } from '@angular/core/testing';
import { AvisoPrivacidad } from './aviso-privacidad';

describe('AvisoPrivacidad', () => {
  it('incluye las secciones de datos, conservación y el acuerdo de jornada', async () => {
    const fixture = TestBed.createComponent(AvisoPrivacidad);
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Conservación');
    expect(texto).toContain('art. 804');
    expect(fixture.nativeElement.querySelector('#acuerdo')).toBeTruthy();
  });
});
