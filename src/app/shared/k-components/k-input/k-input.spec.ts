import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { KInput } from './k-input';

@Component({
  imports: [KInput, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-input label="Correo" type="email" [formControl]="correo" />`,
})
class Anfitrion {
  readonly correo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
}

describe('KInput', () => {
  it('propaga lo escrito al FormControl', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = 'ana@demo.kore.test';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.correo.value).toBe('ana@demo.kore.test');
  });

  it('muestra el error tras markAllAsTouched y lo asocia con aria-describedby', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    fixture.componentInstance.correo.markAllAsTouched();
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const error: HTMLElement = fixture.nativeElement.querySelector('p');
    expect(error.textContent).toContain('Este campo es requerido');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('asocia el label con el input', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(label.htmlFor).toBe(input.id);
  });
});
