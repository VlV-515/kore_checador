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
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { Checada, PersonaAdmin, Solicitud } from '../../../core/models';
import { ChecadasService } from '../../../core/services/checadas.service';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { fechaHoraMx, horaMx } from '../../../core/utils/fechas-mx';
import { KBadge, KButton, KDrawer, KInput, ToastService } from '../../../shared/k-components';
import {
  ESTADO_SOLICITUD,
  ORIGEN_CHECADA,
  TIPO_CHECADA,
} from '../../../shared/presentacion/checadas';

const MIN_COMENTARIO = 5;

/** Drawer para revisar una solicitud: compara con la checada original y la aprueba o la rechaza con comentario. */
@Component({
  selector: 'app-revisar-solicitud',
  imports: [ReactiveFormsModule, KBadge, KButton, KDrawer, KInput],
  templateUrl: './revisar-solicitud.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevisarSolicitud {
  private readonly solicitudes = inject(SolicitudesService);
  private readonly checadas = inject(ChecadasService);
  private readonly toast = inject(ToastService);

  readonly abierto = model(false);
  readonly solicitud = input<Solicitud | null>(null);
  readonly persona = input<PersonaAdmin | null>(null);
  readonly areaNombre = input('');
  readonly resuelta = output<Solicitud>();

  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly horaMx = horaMx;
  protected readonly origenes = ORIGEN_CHECADA;
  protected readonly minimo = MIN_COMENTARIO;
  protected readonly tipo = computed(() => {
    const s = this.solicitud();
    return s ? TIPO_CHECADA[s.tipo] : null;
  });
  protected readonly estado = computed(() => {
    const s = this.solicitud();
    return s ? ESTADO_SOLICITUD[s.estado] : null;
  });
  protected readonly pendiente = computed(() => this.solicitud()?.estado === 'pendiente');

  protected readonly original = signal<Checada | null>(null);
  protected readonly cargandoOriginal = signal(false);
  protected readonly enviando = signal<'aprobar' | 'rechazar' | null>(null);
  protected readonly comentario = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(500)],
  });

  constructor() {
    effect((onCleanup) => {
      const s = this.solicitud();
      if (!this.abierto() || !s) return;
      untracked(() => {
        this.comentario.reset('');
        this.comentario.setValidators([Validators.maxLength(500)]);
        this.original.set(null);
        // Una petición de otra solicitud (o de antes de cerrar) no bloquea los botones de esta.
        this.enviando.set(null);
      });
      if (!s.checadaId) return;
      untracked(() => this.cargandoOriginal.set(true));
      const sub = this.checadas.ver(s.checadaId).subscribe({
        next: (c) => {
          this.original.set(c);
          this.cargandoOriginal.set(false);
        },
        error: () => this.cargandoOriginal.set(false),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected aprobar(): void {
    const s = this.solicitud();
    if (!s || this.enviando()) return;
    this.comentario.setValidators([Validators.maxLength(500)]);
    this.comentario.updateValueAndValidity();
    if (this.comentario.invalid) {
      this.comentario.markAsTouched();
      return;
    }
    const comentario = this.comentario.value.trim();
    this.resolver('aprobar', s, comentario || undefined);
  }

  protected rechazar(): void {
    const s = this.solicitud();
    if (!s || this.enviando()) return;
    // El rechazo exige explicar el motivo (el servidor también lo valida).
    this.comentario.setValidators([
      Validators.required,
      Validators.minLength(MIN_COMENTARIO),
      Validators.maxLength(500),
    ]);
    this.comentario.setValue(this.comentario.value.trim());
    if (this.comentario.invalid) {
      this.comentario.markAsTouched();
      return;
    }
    this.resolver('rechazar', s, this.comentario.value);
  }

  private resolver(accion: 'aprobar' | 'rechazar', s: Solicitud, comentario?: string): void {
    this.enviando.set(accion);
    const peticion =
      accion === 'aprobar'
        ? this.solicitudes.aprobar(s.id, { comentario })
        : this.solicitudes.rechazar(s.id, { comentario });
    const nombre = this.persona()?.nombre ?? 'la persona';
    // La respuesta puede llegar con el drawer cerrado o mostrando otra solicitud: solo toca la vista si sigue siendo la misma.
    const vigente = () => this.abierto() && this.solicitud()?.id === s.id;
    peticion.subscribe({
      next: (r) => {
        const misma = vigente();
        if (misma) this.enviando.set(null);
        this.toast.exito(
          accion === 'aprobar'
            ? `Se agregó la checada corregida de ${nombre}.`
            : `${nombre} verá el comentario en sus solicitudes.`,
          accion === 'aprobar' ? 'Solicitud aprobada' : 'Solicitud rechazada',
        );
        this.resuelta.emit(r);
        if (misma) this.abierto.set(false);
      },
      error: (e: unknown) => {
        const misma = vigente();
        if (misma) this.enviando.set(null);
        if (esFallaTransitoria(e)) return;
        const api = apiErrorDe(e);
        const campo = api?.detalles?.['comentario'];
        if (campo && misma) {
          this.comentario.setErrors({ servidor: campo });
          this.comentario.markAsTouched();
          return;
        }
        this.toast.error(
          api?.mensaje ?? 'No se pudo resolver la solicitud.',
          'No se hizo el cambio',
        );
        // Ya resuelta por otra persona o checada corregida: la lista se actualiza.
        if (api && (api.codigo === 'SOLICITUD_RESUELTA' || api.codigo === 'CHECADA_YA_CORREGIDA')) {
          this.resuelta.emit(s);
          if (misma) this.abierto.set(false);
        }
      },
    });
  }
}
