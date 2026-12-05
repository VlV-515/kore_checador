import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { KCheckbox } from './k-checkbox';

@Component({
  imports: [KCheckbox, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-checkbox [formControl]="acepta">Acepto el aviso</k-checkbox>`,
})
class Anfitrion {
  readonly acepta = new FormControl(false, {
    nonNullable: true,
    validators: Validators.requiredTrue,
  });
}

describe('KCheckbox', () => {
  it('propaga el valor y muestra el error de requiredTrue', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.acepta.markAsTouched();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Debes aceptar para continuar');
    const casilla: HTMLInputElement = fixture.nativeElement.querySelector('input');
    casilla.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.acepta.value).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Debes aceptar');
  });
});
