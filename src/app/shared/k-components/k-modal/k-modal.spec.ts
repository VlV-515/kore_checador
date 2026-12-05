import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KModal } from './k-modal';

@Component({
  imports: [KModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button id="abrir" (click)="abierto.set(true)">Abrir</button>
    <k-modal titulo="Confirmar" [(abierto)]="abierto">
      <input id="dentro" />
    </k-modal>`,
})
class Anfitrion {
  readonly abierto = signal(false);
}

describe('KModal', () => {
  it('abre como diálogo modal con título asociado', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.abierto.set(true);
    await fixture.whenStable();
    const dialogo = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialogo).toBeTruthy();
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    const titulo = document.getElementById(dialogo.getAttribute('aria-labelledby') ?? '');
    expect(titulo?.textContent).toContain('Confirmar');
  });

  it('se cierra con Escape y actualiza el model', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.abierto.set(true);
    await fixture.whenStable();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.abierto()).toBe(false);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
