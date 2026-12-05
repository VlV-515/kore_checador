import { TestBed } from '@angular/core/testing';
import { KToast } from './k-toast';
import { ToastService } from './toast.service';

describe('KToast', () => {
  it('anuncia info en la región polite y errores en la assertive', async () => {
    const fixture = TestBed.createComponent(KToast);
    const servicio = TestBed.inject(ToastService);
    servicio.exito('Checada registrada');
    servicio.error('Secuencia inválida');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain('Checada registrada');
    expect(el.querySelector('[aria-live="assertive"]')?.textContent).toContain(
      'Secuencia inválida',
    );
  });

  it('cierra el toast con su botón', async () => {
    const fixture = TestBed.createComponent(KToast);
    TestBed.inject(ToastService).info('Hola');
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Hola');
  });
});
