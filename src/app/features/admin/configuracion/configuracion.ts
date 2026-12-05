import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { Configuracion, RANGOS_CONFIGURACION } from '../../../core/models';
import { ConfiguracionService } from '../../../core/services/configuracion.service';
import {
  KButton,
  KCard,
  KCheckbox,
  KIcon,
  KInput,
  ToastService,
} from '../../../shared/k-components';
import { aplicarErroresServidor } from '../../../shared/validators/errores-servidor';

/** Número entero (la API rechaza decimales). */
function entero(control: AbstractControl): ValidationErrors | null {
  const v: unknown = control.value;
  return v === '' || v === null || (typeof v === 'number' && Number.isInteger(v))
    ? null
    : { entero: true };
}

function rango(campo: keyof typeof RANGOS_CONFIGURACION) {
  const { min, max } = RANGOS_CONFIGURACION[campo];
  return [Validators.required, entero, Validators.min(min), Validators.max(max)];
}

/** Configuración del checador: límite semanal, umbrales de alertas y retención. Cambios a la bitácora. */
@Component({
  selector: 'app-configuracion',
  imports: [ReactiveFormsModule, RouterLink, KButton, KCard, KCheckbox, KIcon, KInput],
  templateUrl: './configuracion.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionPagina {
  private readonly servicio = inject(ConfiguracionService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly rangos = RANGOS_CONFIGURACION;
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal(false);
  protected readonly guardando = signal(false);
  /** Última configuración guardada (para saber si hay cambios y para descartar). */
  protected readonly guardada = signal<Configuracion | null>(null);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    limiteSemanalHoras: [46 as number, rango('limiteSemanalHoras')],
    alertaJornadaHoras: [12 as number, rango('alertaJornadaHoras')],
    alertaSemanaSinConfirmar: [true],
    retencionAnios: [2 as number, rango('retencionAnios')],
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.servicio
      .obtener()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.aplicar(c);
          this.cargando.set(false);
        },
        error: () => {
          this.errorCarga.set(true);
          this.cargando.set(false);
        },
      });
  }

  private aplicar(c: Configuracion): void {
    this.guardada.set(c);
    this.formulario.reset(c);
  }

  protected descartar(): void {
    const c = this.guardada();
    if (c) this.formulario.reset(c);
  }

  protected guardar(): void {
    if (this.guardando() || this.cargando()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    if (this.formulario.pristine) {
      this.toast.info('No hay cambios que guardar.');
      return;
    }
    this.guardando.set(true);
    const datos = this.formulario.getRawValue();
    // Bloqueado mientras guarda: lo escrito durante la petición se perdería al aplicar la respuesta.
    this.formulario.disable({ emitEvent: false });
    this.servicio
      .guardar(datos)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.guardando.set(false);
          this.formulario.enable({ emitEvent: false });
          this.aplicar(c);
          this.toast.exito(
            'El tablero y Mi registro ya usan los valores nuevos. El cambio quedó en la bitácora.',
            'Configuración guardada',
          );
        },
        error: (e: unknown) => {
          this.guardando.set(false);
          this.formulario.enable({ emitEvent: false });
          if (esFallaTransitoria(e)) return;
          const api = apiErrorDe(e);
          if (!aplicarErroresServidor(this.formulario, api?.detalles)) {
            this.toast.error(api?.mensaje ?? 'No se pudo guardar.', 'No se guardó');
          }
        },
      });
  }
}
