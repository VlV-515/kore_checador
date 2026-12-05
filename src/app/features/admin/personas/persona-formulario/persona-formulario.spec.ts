import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService, HttpAuthService } from '../../../../core/auth/auth.service';
import { PersonaFormulario } from './persona-formulario';

describe('PersonaFormulario', () => {
  it('un 409 CORREO_DUPLICADO marca el campo correo y no cierra el drawer', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useClass: HttpAuthService },
      ],
    });
    const fixture = TestBed.createComponent(PersonaFormulario);
    fixture.componentRef.setInput('areas', [
      { id: 'a-scm', clave: 'SCM', nombre: 'Cadena de suministro', activa: true },
    ]);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
    const c = fixture.componentInstance as unknown as {
      guardar(): void;
      formulario: {
        setValue(v: { nombre: string; correo: string; rol: string; areaId: string }): void;
        controls: { correo: { hasError(e: string): boolean } };
      };
    };
    c.formulario.setValue({
      nombre: 'Rosa Prueba',
      correo: 'empleado@demo.kore.test',
      rol: 'empleado',
      areaId: 'a-scm',
    });
    c.guardar();
    c.guardar();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/personas').flush(
      {
        codigo: 'CORREO_DUPLICADO',
        mensaje: 'Ya existe una persona con ese correo.',
        detalles: { correo: 'Ya existe una persona con ese correo' },
      },
      { status: 409, statusText: 'Conflict' },
    );
    expect(c.formulario.controls.correo.hasError('servidor')).toBe(true);
    expect(fixture.componentInstance.abierto()).toBe(true);
    http.verify();
    fixture.componentRef.setInput('abierto', false);
    await fixture.whenStable();
  });
});
