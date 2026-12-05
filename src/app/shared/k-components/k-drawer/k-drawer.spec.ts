import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KDrawer } from './k-drawer';

@Component({
  imports: [KDrawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-drawer titulo="Invitar persona" [(abierto)]="abierto"><input /></k-drawer>`,
})
class Anfitrion {
  readonly abierto = signal(true);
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
});
