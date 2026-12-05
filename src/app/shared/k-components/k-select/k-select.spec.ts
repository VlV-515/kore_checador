import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { KSelect, KSelectOption } from './k-select';

@Component({
  imports: [KSelect, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<k-select label="Área" [options]="opciones" [formControl]="area" />`,
})
class Anfitrion {
  readonly opciones: KSelectOption<string>[] = [
    { label: 'SCM', value: 'scm' },
    { label: 'WMS', value: 'wms' },
  ];
  readonly area = new FormControl<string | null>(null, Validators.required);
}

describe('KSelect', () => {
  it('muestra el valor escrito por el FormControl', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.area.setValue('wms');
    await fixture.whenStable();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(boton.textContent).toContain('WMS');
    expect(boton.getAttribute('role')).toBe('combobox');
  });

  it('abre la lista, selecciona una opción y propaga el valor', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    boton.click();
    await fixture.whenStable();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    const opciones = document.querySelectorAll<HTMLElement>('[role="option"]');
    expect(opciones.length).toBe(2);
    opciones[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.area.value).toBe('scm');
    expect(boton.getAttribute('aria-expanded')).toBe('false');
  });

  it('conserva el valor al elegir de nuevo la opción actual', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.area.setValue('scm');
    await fixture.whenStable();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    boton.click();
    await fixture.whenStable();
    const opcion = document.querySelector<HTMLElement>('[role="option"][aria-selected="true"]');
    opcion?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.area.value).toBe('scm');
  });

  it('muestra el error de requerido al marcar como tocado', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    fixture.componentInstance.area.markAsTouched();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Este campo es requerido');
  });
});
