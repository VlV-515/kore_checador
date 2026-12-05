import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KCard } from './k-card';

@Component({
  imports: [KCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-card titulo="Hoy" descripcion="Resumen">
    <button kCardAcciones>Ver</button>
    <p>Contenido</p>
  </k-card>`,
})
class Anfitrion {}

describe('KCard', () => {
  it('muestra título, descripción, acciones y contenido proyectado', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h2')?.textContent).toContain('Hoy');
    expect(el.querySelector('header button')?.textContent).toContain('Ver');
    expect(el.textContent).toContain('Contenido');
  });
});
