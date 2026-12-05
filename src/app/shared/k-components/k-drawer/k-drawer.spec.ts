import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KDrawer } from './k-drawer';

@Component({
  imports: [KDrawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-drawer
    titulo="Invitar persona"
    [(abierto)]="abierto"
    (cerrado)="cierres = cierres + 1"
    ><input
  /></k-drawer>`,
})
class Anfitrion {
  readonly abierto = signal(true);
  cierres = 0;
}

describe('KDrawer', () => {
  it('abre como diálogo y cierra con Escape', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const dialogo = document.querySelector('[role="dialog"]');
    expect(dialogo?.textContent).toContain('Invitar persona');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.abierto()).toBe(false);
  });

  it('cierra con clic en el fondo y emite cerrado también si el padre lo cierra', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    (document.querySelector('.k-modal-fondo') as HTMLElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.abierto()).toBe(false);
    expect(fixture.componentInstance.cierres).toBe(1);
    fixture.componentInstance.abierto.set(true);
    await fixture.whenStable();
    fixture.componentInstance.abierto.set(false);
    await fixture.whenStable();
    expect(fixture.componentInstance.cierres).toBe(2);
  });
});
