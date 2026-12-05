import { TestBed } from '@angular/core/testing';
import { KButton } from './k-button';

describe('KButton', () => {
  async function crear(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(KButton);
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    await fixture.whenStable();
    return fixture;
  }

  it('muestra el label y emite onClick', async () => {
    const fixture = await crear({ label: 'Guardar' });
    let clics = 0;
    fixture.componentInstance.onClick.subscribe(() => clics++);
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(boton.textContent).toContain('Guardar');
    boton.click();
    expect(clics).toBe(1);
  });

  it('no emite cuando está deshabilitado o cargando', async () => {
    const fixture = await crear({ label: 'Enviar', loading: true });
    let clics = 0;
    fixture.componentInstance.onClick.subscribe(() => clics++);
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    // loading conserva el foco: aria-disabled en lugar de disabled nativo
    expect(boton.disabled).toBe(false);
    expect(boton.getAttribute('aria-disabled')).toBe('true');
    expect(boton.getAttribute('aria-busy')).toBe('true');
    boton.click();
    expect(clics).toBe(0);
  });

  it('usa el label como nombre accesible en modo solo ícono', async () => {
    const fixture = await crear({ label: 'Cerrar', icon: 'x', soloIcono: true });
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(boton.getAttribute('aria-label')).toBe('Cerrar');
    expect(boton.textContent?.trim()).toBe('');
  });

  it('acepta un nombre accesible más específico que el texto visible', async () => {
    const fixture = await crear({
      label: 'Revisar',
      etiquetaAccesible: 'Revisar solicitud de Ana',
    });
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(boton.getAttribute('aria-label')).toBe('Revisar solicitud de Ana');
    expect(boton.textContent?.trim()).toBe('Revisar');
  });
});
