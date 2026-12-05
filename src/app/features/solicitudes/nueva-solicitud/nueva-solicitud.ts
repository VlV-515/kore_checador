import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { Checada, Solicitud, TipoChecada } from '../../../core/models';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { diaClaveMx, horaMx, mxAUtc } from '../../../core/utils/fechas-mx';
import {
  KButton,
  KInput,
  KModal,
  KSelect,
  KSelectOption,
  ToastService,
} from '../../../shared/k-components';
import { TIPO_CHECADA } from '../../../shared/presentacion/checadas';
import { aplicarErroresServidor } from '../../../shared/validators/errores-servidor';

export const MIN_MOTIVO = 10;

/** `YYYY-MM-DD` + `HH:MM` (hora de México) → instante UTC, o `null` si falta algo. */
function instante(fecha: string, hora: string): Date | null {
  if (!fecha || !hora) return null;
  const [a, m, d] = fecha.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return mxAUtc(a, m, d, h, min);
}

/** La fecha y hora propuestas no pueden ser futuras (el servidor lo vuelve a validar). */
function noFutura(grupo: AbstractControl): ValidationErrors | null {
  const hora = grupo.get('hora');
  const ts = instante(grupo.get('fecha')?.value as string, hora?.value as string);
  const futura = !!ts && ts.getTime() > Date.now();
  if (hora) {
    const { futura: _quitar, ...resto } = hora.errors ?? {};
    void _quitar;
    hora.setErrors(futura ? { ...resto, futura: true } : Object.keys(resto).length ? resto : null);
  }
  return null;
}

/** Modal para pedir una corrección: tipo, fecha y hora propuestas y motivo. Nunca modifica la checada original. */
@Component({
  selector: 'app-nueva-solicitud',
  imports: [ReactiveFormsModule, KButton, KInput, KModal, KSelect],
  templateUrl: './nueva-solicitud.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NuevaSolicitud {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly solicitudes = inject(SolicitudesService);
  private readonly toast = inject(ToastService);

  readonly abierto = model<boolean>(false);
  /** Día sugerido (`YYYY-MM-DD`). */
  readonly fecha = input<string>('');
  /** Checada que se corrige (opcional): fija el tipo y se envía como `checadaId`. */
  readonly checada = input<Checada | null>(null);
  readonly creada = output<Solicitud>();

  protected readonly enviando = signal(false);
  protected readonly hoy = signal(diaClaveMx(Date.now()));
  protected readonly minimo = MIN_MOTIVO;
  protected readonly tipos: KSelectOption<TipoChecada>[] = (
    Object.keys(TIPO_CHECADA) as TipoChecada[]
  ).map((t) => ({ label: TIPO_CHECADA[t].label, value: t }));

  protected readonly formulario = this.fb.group(
    {
      tipo: this.fb.control<TipoChecada | null>(null, Validators.required),
      fecha: ['', Validators.required],
      hora: ['', Validators.required],
      motivo: ['', [Validators.required, Validators.minLength(MIN_MOTIVO)]],
    },
    { validators: noFutura },
  );

  constructor() {
    // Al abrir, se precarga con el día o la checada elegida.
    effect(() => {
      if (!this.abierto()) return;
      const c = this.checada();
      const fecha = this.fecha();
      untracked(() => {
        this.hoy.set(diaClaveMx(Date.now()));
        this.formulario.reset({
          tipo: c?.tipo ?? null,
          fecha: c ? diaClaveMx(c.ts) : fecha || this.hoy(),
          hora: c ? horaMx(c.ts) : '',
          motivo: '',
        });
        if (c) this.formulario.controls.tipo.disable();
        else this.formulario.controls.tipo.enable();
      });
    });
  }

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { tipo, fecha, hora, motivo } = this.formulario.getRawValue();
    const checada = this.checada();
    this.enviando.set(true);
    this.solicitudes
      .crear({
        tipo: tipo as TipoChecada,
        ts: instante(fecha, hora)!.toISOString(),
        motivo,
        ...(checada ? { checadaId: checada.id } : {}),
      })
      .subscribe({
        next: (s) => {
          this.enviando.set(false);
          this.toast.exito('Tu administración la revisará.', 'Solicitud enviada');
          this.creada.emit(s);
          this.abierto.set(false);
        },
        error: (e: unknown) => {
          this.enviando.set(false);
          if (esFallaTransitoria(e)) return; // el interceptor ya avisó
          const api = apiErrorDe(e);
          const { ts, ...resto } = api?.detalles ?? {};
          const marcados = aplicarErroresServidor(this.formulario, {
            ...resto,
            ...(ts ? { hora: ts } : {}),
          });
          if (!marcados) {
            this.toast.error(api?.mensaje ?? 'No se pudo enviar la solicitud.', 'No se envió');
          }
        },
      });
  }
}
