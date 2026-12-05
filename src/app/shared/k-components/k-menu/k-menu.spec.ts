import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KMenu, KMenuItem } from './k-menu';

@Component({
  imports: [KMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-menu label="Cuenta" [items]="items" (seleccion)="elegido.set($event)">Yo</k-menu>`,
})
class Anfitrion {
  readonly items: KMenuItem[] = [
    { valor: 'aviso', label: 'Aviso de privacidad' },
    { valor: 'salir', label: 'Cerrar sesión', peligro: true },
  ];
  readonly elegido = signal('');
}

describe('KMenu', () => {
  it('abre el menú con el disparador y emite la opción elegida', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const disparador: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(disparador.getAttribute('aria-haspopup')).toBe('true');
    disparador.click();
    await fixture.whenStable();
    expect(disparador.getAttribute('aria-expanded')).toBe('true');
    const opciones = fixture.nativeElement.querySelectorAll('[role="menuitem"]');
    expect(opciones.length).toBe(2);
    (opciones[1] as HTMLElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.elegido()).toBe('salir');
  });
});
