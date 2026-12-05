import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorDe } from '../../../core/http/error.interceptor';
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
  /** Checada que se corrige (opcional). */
  readonly checada = input<Checada | null>(null);
  readonly creada = output<Solicitud>();

  protected readonly enviando = signal(false);
  protected readonly hoy = diaClaveMx(Date.now());
  protected readonly minimo = MIN_MOTIVO;
  protected readonly tipos: KSelectOption<TipoChecada>[] = (
    Object.keys(TIPO_CHECADA) as TipoChecada[]
  ).map((t) => ({ label: TIPO_CHECADA[t].label, value: t }));

  protected readonly formulario = this.fb.group({
    tipo: this.fb.control<TipoChecada | null>(null, Validators.required),
    fecha: ['', Validators.required],
    hora: ['', Validators.required],
    motivo: ['', [Validators.required, Validators.minLength(MIN_MOTIVO)]],
  });

  constructor() {
    // Al abrir, se precarga con el día o la checada elegida.
    effect(() => {
      if (!this.abierto()) return;
      const c = this.checada();
      this.formulario.reset({
        tipo: c?.tipo ?? null,
        fecha: c ? diaClaveMx(c.ts) : this.fecha() || this.hoy,
        hora: c ? horaMx(c.ts) : '',
        motivo: '',
      });
    });
  }

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { tipo, fecha, hora, motivo } = this.formulario.getRawValue();
    const [a, m, d] = fecha.split('-').map(Number);
    const [h, min] = hora.split(':').map(Number);
    this.enviando.set(true);
    this.solicitudes
      .crear({
        tipo: tipo as TipoChecada,
        ts: mxAUtc(a, m, d, h, min).toISOString(),
        motivo,
        ...(this.checada() ? { checadaId: this.checada()!.id } : {}),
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
          const api = apiErrorDe(e);
          if (api?.detalles) {
            const { ts, ...resto } = api.detalles;
            aplicarErroresServidor(this.formulario, { ...resto, ...(ts ? { hora: ts } : {}) });
          }
        },
      });
  }
}
