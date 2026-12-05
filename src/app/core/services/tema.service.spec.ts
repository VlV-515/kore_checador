import { TestBed } from '@angular/core/testing';
import { LLAVE_TEMA, TemaService } from './tema.service';

describe('TemaService', () => {
  beforeEach(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.clear();
  });

  it('alterna el tema, aplica data-theme y lo persiste', () => {
    const servicio = TestBed.inject(TemaService);
    expect(servicio.tema()).toBe('dark');
    servicio.alternar();
    TestBed.tick();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(LLAVE_TEMA)).toBe('light');
  });
});
