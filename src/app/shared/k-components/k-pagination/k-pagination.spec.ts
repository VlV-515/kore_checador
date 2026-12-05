import { TestBed } from '@angular/core/testing';
import { KPagination } from './k-pagination';

describe('KPagination', () => {
  it('muestra el rango y avanza sin pasarse de la última página', async () => {
    const fixture = TestBed.createComponent(KPagination);
    fixture.componentRef.setInput('pagina', 2);
    fixture.componentRef.setInput('tamanoPagina', 10);
    fixture.componentRef.setInput('total', 25);
    const emitidas: number[] = [];
    fixture.componentInstance.paginaChange.subscribe((p) => emitidas.push(p));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('11–20 de 25');
    expect(el.textContent).toContain('Página 2 de 3');
    const [anterior, siguiente] = el.querySelectorAll<HTMLButtonElement>('k-button button');
    siguiente.click();
    anterior.click();
    expect(emitidas).toEqual([3, 1]);
    fixture.componentRef.setInput('pagina', 3);
    await fixture.whenStable();
    expect(siguiente.disabled || siguiente.getAttribute('aria-disabled') === 'true').toBe(true);
  });

  it('mientras carga ignora el clic y, al llegar a la última página, pasa el foco al otro botón', async () => {
    const fixture = TestBed.createComponent(KPagination);
    fixture.componentRef.setInput('pagina', 2);
    fixture.componentRef.setInput('tamanoPagina', 10);
    fixture.componentRef.setInput('total', 25);
    fixture.componentRef.setInput('disabled', true);
    const emitidas: number[] = [];
    fixture.componentInstance.paginaChange.subscribe((p) => emitidas.push(p));
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const [anterior, siguiente] = (
      fixture.nativeElement as HTMLElement
    ).querySelectorAll<HTMLButtonElement>('k-button button');
    siguiente.click();
    expect(emitidas).toEqual([]);
    fixture.componentRef.setInput('disabled', false);
    await fixture.whenStable();
    siguiente.focus();
    siguiente.click();
    expect(emitidas).toEqual([3]);
    fixture.componentRef.setInput('pagina', 3);
    await fixture.whenStable();
    expect(document.activeElement).toBe(anterior);
    fixture.nativeElement.remove();
  });

  it('acota el rango si la página quedó fuera de la lista', async () => {
    const fixture = TestBed.createComponent(KPagination);
    fixture.componentRef.setInput('pagina', 2);
    fixture.componentRef.setInput('tamanoPagina', 10);
    fixture.componentRef.setInput('total', 10);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('1–10 de 10');
    expect(el.textContent).toContain('Página 1 de 1');
  });
});
