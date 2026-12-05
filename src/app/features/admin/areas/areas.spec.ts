import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Area, Lista } from '../../../core/models';
import { Areas } from './areas';

const areas: Lista<Area> = {
  items: [
    { id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro', activa: true, personas: 4 },
    { id: 'a-mkt', clave: 'MKT', nombre: 'Marketing', activa: false, personas: 0 },
  ],
  total: 2,
  pagina: 1,
  tamanoPagina: 2,
};

describe('Areas', () => {
  function crear() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Areas);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/areas').flush(areas);
    fixture.detectChanges();
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('lista áreas con clave, personas y estado', () => {
    const { el } = crear();
    const texto = el.textContent ?? '';
    expect(texto).toContain('SCM');
    expect(texto).toContain('Cadena de suministro');
    expect(texto).toContain('Inactiva');
  });

  it('crear manda la clave y el nombre; un 409 marca el campo clave', async () => {
    const { fixture, http } = crear();
    const c = fixture.componentInstance as unknown as {
      nueva(): void;
      guardar(): void;
      formulario: {
        setValue(v: { clave: string; nombre: string }): void;
        controls: { clave: { hasError(e: string): boolean } };
      };
    };
    c.nueva();
    c.formulario.setValue({ clave: 'SCM', nombre: 'Otra' });
    c.guardar();
    const req = http.expectOne('/api/v1/areas');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ clave: 'SCM', nombre: 'Otra' });
    req.flush(
      {
        codigo: 'CLAVE_DUPLICADA',
        mensaje: 'Ya existe un área con esa clave.',
        detalles: { clave: 'Ya existe un área con esa clave.' },
      },
      { status: 409, statusText: 'Conflict' },
    );
    expect(c.formulario.controls.clave.hasError('servidor')).toBe(true);
  });
});
