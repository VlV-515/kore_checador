import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { Area } from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import {
  KBadge,
  KButton,
  KCelda,
  KInput,
  KMenu,
  KMenuItem,
  KModal,
  KTable,
  KTableColumna,
  ToastService,
} from '../../../shared/k-components';
import { aplicarErroresServidor } from '../../../shared/validators/errores-servidor';
import { NavPersonas } from '../personas/nav-personas';

type Accion = 'renombrar' | 'desactivar' | 'activar';

/** Catálogo de áreas: crear, renombrar y activar o desactivar (no se borran: hay registros que las usan). */
@Component({
  selector: 'app-areas',
  imports: [
    ReactiveFormsModule,
    KBadge,
    KButton,
    KCelda,
    KInput,
    KMenu,
    KModal,
    KTable,
    NavPersonas,
  ],
  templateUrl: './areas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Areas {
  private readonly servicio = inject(AreasService);
  private readonly toast = inject(ToastService);

  protected readonly columnas: KTableColumna[] = [
    { clave: 'clave', titulo: 'Clave' },
    { clave: 'nombre', titulo: 'Nombre' },
    { clave: 'personas', titulo: 'Personas', alinear: 'fin', ocultarEnMovil: true },
    { clave: 'estado', titulo: 'Estado' },
    { clave: 'acciones', titulo: 'Acciones', tituloOculto: true, alinear: 'fin' },
  ];

  protected readonly areas = signal<Area[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);

  protected readonly modalAbierto = signal(false);
  protected readonly editada = signal<Area | null>(null);
  protected readonly enviando = signal(false);
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    clave: ['', [Validators.required, Validators.pattern(/^[A-Za-zÑñ]{2,6}$/)]],
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.servicio.listar().subscribe({
      next: (a) => {
        this.areas.set(a);
        this.cargando.set(false);
        this.error.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }

  protected acciones(a: Area): KMenuItem<Accion>[] {
    return [
      { valor: 'renombrar', label: 'Cambiar nombre', icon: 'edit' },
      a.activa
        ? { valor: 'desactivar', label: 'Desactivar', icon: 'x', peligro: true }
        : { valor: 'activar', label: 'Activar', icon: 'check' },
    ];
  }

  protected nueva(): void {
    this.editada.set(null);
    this.formulario.reset({ clave: '', nombre: '' });
    this.formulario.controls.clave.enable();
    this.modalAbierto.set(true);
  }

  protected alElegir(a: Area, accion: string): void {
    if (accion === 'renombrar') {
      this.editada.set(a);
      this.formulario.reset({ clave: a.clave, nombre: a.nombre });
      this.formulario.controls.clave.disable();
      this.modalAbierto.set(true);
      return;
    }
    const activa = accion === 'activar';
    this.servicio.actualizar(a.id, { activa }).subscribe({
      next: (r) => {
        this.toast.exito(
          activa
            ? `${r.nombre} vuelve a estar disponible para asignar personas.`
            : `${r.nombre} ya no aparece al invitar o asignar personas.`,
          activa ? 'Área activada' : 'Área desactivada',
        );
        this.cargar();
      },
      error: (e: unknown) => {
        if (esFallaTransitoria(e)) return;
        this.toast.error(
          apiErrorDe(e)?.mensaje ?? 'No se pudo cambiar el área.',
          'No se hizo el cambio',
        );
      },
    });
  }

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { clave, nombre } = this.formulario.getRawValue();
    const a = this.editada();
    const peticion = a
      ? this.servicio.actualizar(a.id, { nombre: nombre.trim() })
      : this.servicio.crear({ clave: clave.trim(), nombre: nombre.trim() });
    this.enviando.set(true);
    peticion.subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.modalAbierto.set(false);
        this.toast.exito(
          a ? `Guardamos el nombre de ${r.clave}.` : `Creamos el área ${r.nombre}.`,
          a ? 'Área actualizada' : 'Área creada',
        );
        this.cargar();
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        if (esFallaTransitoria(e)) return;
        const api = apiErrorDe(e);
        if (!aplicarErroresServidor(this.formulario, api?.detalles)) {
          this.toast.error(api?.mensaje ?? 'No se pudo guardar.', 'No se guardó');
        }
      },
    });
  }
}
