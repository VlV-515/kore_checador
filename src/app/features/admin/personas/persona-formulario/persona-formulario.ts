import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { apiErrorDe, esFallaTransitoria } from '../../../../core/http/error.interceptor';
import { Area, PersonaAdmin, Rol } from '../../../../core/models';
import { PersonasService } from '../../../../core/services/personas.service';
import {
  KButton,
  KDrawer,
  KInput,
  KSelect,
  KSelectOption,
  ToastService,
} from '../../../../shared/k-components';
import { ROL_PERSONA } from '../../../../shared/presentacion/personas';
import { aplicarErroresServidor } from '../../../../shared/validators/errores-servidor';

/** Drawer para invitar a una persona o cambiar su rol y área. */
@Component({
  selector: 'app-persona-formulario',
  imports: [ReactiveFormsModule, KButton, KDrawer, KInput, KSelect],
  templateUrl: './persona-formulario.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonaFormulario {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly personas = inject(PersonasService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly abierto = model<boolean>(false);
  /** Persona a editar; `null` = invitar. */
  readonly persona = input<PersonaAdmin | null>(null);
  readonly areas = input<Area[]>([]);
  readonly guardado = output<PersonaAdmin>();

  protected readonly enviando = signal(false);
  protected readonly editando = computed(() => !!this.persona());
  protected readonly esYo = computed(() => this.persona()?.id === this.auth.persona()?.id);
  protected readonly roles: KSelectOption<Rol>[] = (Object.keys(ROL_PERSONA) as Rol[]).map((r) => ({
    label: ROL_PERSONA[r],
    value: r,
  }));
  protected readonly opcionesArea = computed<KSelectOption<string>[]>(() =>
    this.areas()
      .filter((a) => a.activa || a.id === this.persona()?.areaId)
      .map((a) => ({ label: a.nombre, value: a.id })),
  );

  protected readonly formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email]],
    rol: this.fb.control<Rol | null>('empleado', Validators.required),
    areaId: this.fb.control<string | null>(null, Validators.required),
  });

  constructor() {
    effect(() => {
      if (!this.abierto()) return;
      const p = this.persona();
      const yo = this.esYo();
      untracked(() => {
        this.formulario.reset({
          nombre: p?.nombre ?? '',
          correo: p?.correo ?? '',
          rol: p?.rol ?? 'empleado',
          areaId: p?.areaId ?? null,
        });
        const { nombre, correo, rol } = this.formulario.controls;
        if (p) {
          nombre.disable();
          correo.disable();
        } else {
          nombre.enable();
          correo.enable();
        }
        if (yo) rol.disable();
        else rol.enable();
      });
    });
  }

  protected guardar(): void {
    if (this.enviando()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { nombre, correo, rol, areaId } = this.formulario.getRawValue();
    const p = this.persona();
    const peticion = p
      ? this.personas.actualizar(p.id, {
          ...(this.esYo() ? {} : { rol: rol as Rol }),
          areaId: areaId as string,
        })
      : this.personas.invitar({ nombre, correo, rol: rol as Rol, areaId: areaId as string });
    this.enviando.set(true);
    peticion.subscribe({
      next: (guardada) => {
        this.enviando.set(false);
        if (p)
          this.toast.exito(`Guardamos los cambios de ${guardada.nombre}.`, 'Persona actualizada');
        else this.toast.exito(`Enviamos la invitación a ${guardada.correo}.`, 'Invitación enviada');
        this.guardado.emit(guardada);
        this.abierto.set(false);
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
