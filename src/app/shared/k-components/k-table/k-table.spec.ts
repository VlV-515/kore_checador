import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KCelda, KTable, KTableColumna, KTableOrden } from './k-table';

interface Fila {
  id: string;
  nombre: string;
  area: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KTable, KCelda],
  template: `
    <k-table
      etiqueta="Personas"
      [columnas]="columnas"
      [filas]="filas()"
      [loading]="cargando()"
      [orden]="orden()"
      vacio="Sin personas"
      (ordenChange)="orden.set($event)"
    >
      <ng-template kCelda="nombre" let-fila
        ><strong>{{ fila.nombre }}</strong></ng-template
      >
    </k-table>
  `,
})
class Anfitrion {
  readonly columnas: KTableColumna[] = [
    { clave: 'nombre', titulo: 'Nombre', ordenable: true },
    { clave: 'area', titulo: 'Área' },
  ];
  readonly filas = signal<Fila[]>([{ id: '1', nombre: 'Ana', area: 'SCM' }]);
  readonly cargando = signal(false);
  readonly orden = signal<KTableOrden | null>(null);
}

describe('KTable', () => {
  it('pinta celdas por defecto y por plantilla, y ordena con aria-sort', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('td strong')?.textContent).toBe('Ana');
    expect(el.textContent).toContain('SCM');
    const th = el.querySelector('th')!;
    expect(th.getAttribute('aria-sort')).toBe('none');
    th.querySelector('button')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.orden()).toEqual({ clave: 'nombre', direccion: 'asc' });
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    th.querySelector('button')!.click();
    await fixture.whenStable();
    expect(th.getAttribute('aria-sort')).toBe('descending');
  });

  it('muestra el estado vacío y el de carga', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.componentInstance.filas.set([]);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Sin personas');
    fixture.componentInstance.cargando.set(true);
    await fixture.whenStable();
    const tabla = (fixture.nativeElement as HTMLElement).querySelector('table')!;
    expect(tabla.getAttribute('aria-busy')).toBe('true');
    expect(tabla.querySelectorAll('tbody tr[aria-hidden="true"]').length).toBe(5);
  });
});
