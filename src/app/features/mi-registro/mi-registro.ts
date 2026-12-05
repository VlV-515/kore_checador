import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { apiErrorDe } from '../../core/http/error.interceptor';
import { DiaRegistro, SemanaRegistro } from '../../core/models';
import { RegistroService } from '../../core/services/registro.service';
import {
  diaCortoClave,
  esLunes,
  fechaCortaClave,
  fechaHoraMx,
  horaMx,
  inicioDiaMx,
  lunesDe,
  sumarDias,
} from '../../core/utils/fechas-mx';
import { formatoHHMM, formatoHoras } from '../../core/utils/horas';
import {
  KBadge,
  KButton,
  KCard,
  KIcon,
  KModal,
  KProgress,
  KStat,
  ToastService,
} from '../../shared/k-components';
import { TIPO_CHECADA } from '../../shared/presentacion/checadas';
import { NuevaSolicitud } from '../solicitudes/nueva-solicitud/nueva-solicitud';

/** Mi registro: semana de lunes a domingo con horas por día, total contra el límite y confirmación. */
@Component({
  selector: 'app-mi-registro',
  imports: [KBadge, KButton, KCard, KIcon, KModal, KProgress, KStat, NuevaSolicitud],
  templateUrl: './mi-registro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiRegistro {
  private readonly registro = inject(RegistroService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Query param `?semana=YYYY-MM-DD` (lunes). */
  readonly semana = input<string>();

  protected readonly tipos = TIPO_CHECADA;
  protected readonly horaMx = horaMx;
  protected readonly formatoHHMM = formatoHHMM;
  protected readonly formatoHoras = formatoHoras;
  protected readonly diaCorto = diaCortoClave;
  /** Se recalcula al cargar: una pestaña abierta pasado el domingo puede llegar a la semana nueva. */
  private readonly lunesActual = signal(lunesDe(Date.now()));

  protected readonly lunes = computed(() => {
    const s = this.semana();
    const actual = this.lunesActual();
    return s && esLunes(s) && s <= actual ? s : actual;
  });
  protected readonly esActual = computed(() => this.lunes() === this.lunesActual());
  protected readonly rango = computed(() => {
    const lunes = this.lunes();
    return `${fechaCortaClave(lunes)} – ${fechaCortaClave(sumarDias(lunes, 6), true)}`;
  });

  private readonly respuesta = signal<SemanaRegistro | null>(null);
  /** Solo la semana que se ve: mientras carga otra, no se muestran (ni se usan) datos de la anterior. */
  protected readonly datos = computed(() => {
    const r = this.respuesta();
    return r && r.semana === this.lunes() ? r : null;
  });
  private readonly recarga = signal(0);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly modalConfirmar = signal(false);
  protected readonly modalSolicitud = signal(false);
  protected readonly diaSolicitud = signal('');

  protected readonly total = computed(() => this.datos()?.minutosTotales ?? 0);
  protected readonly limite = computed(() => this.datos()?.limiteMinutos ?? 46 * 60);
  protected readonly sobreLimite = computed(() => this.total() > this.limite());
  protected readonly textoTotal = computed(
    () => `${formatoHoras(this.total())} de ${this.limite() / 60} h`,
  );
  protected readonly estadoSemana = computed(() => {
    const d = this.datos();
    if (!d) return null;
    if (d.confirmacion)
      return {
        label: `Confirmada el ${fechaHoraMx(d.confirmacion.confirmadaEn)}`,
        tono: 'success' as const,
        icon: 'check' as const,
      };
    if (!d.cerrada)
      return { label: 'Semana en curso', tono: 'info' as const, icon: 'clock' as const };
    return {
      label: 'Pendiente de confirmar',
      tono: 'accent' as const,
      icon: 'alert-circle' as const,
    };
  });
  protected readonly ayudaConfirmar = computed(() => {
    switch (this.datos()?.motivoNoConfirmable) {
      case 'SEMANA_EN_CURSO':
        return 'Podrás confirmarla cuando termine el domingo.';
      case 'JORNADA_ABIERTA':
        return 'Tienes una jornada abierta en esta semana: registra tu salida antes de confirmar.';
      case 'SOLICITUDES_PENDIENTES':
        return this.datos()?.solicitudesPendientes === 1
          ? 'Tienes 1 solicitud pendiente en esta semana: podrás confirmarla cuando se resuelva.'
          : `Tienes ${this.datos()?.solicitudesPendientes} solicitudes pendientes en esta semana: podrás confirmarla cuando se resuelvan.`;
      default:
        return 'Al confirmar aceptas que este registro refleja tu jornada de la semana.';
    }
  });

  protected readonly diasConAviso = computed(
    () => this.datos()?.dias.filter((d) => d.incompleta || d.abiertaVencida).length ?? 0,
  );

  constructor() {
    // switchMap cancela la petición de la semana anterior: ni su respuesta ni su error llegan tarde.
    toObservable(computed(() => ({ lunes: this.lunes(), recarga: this.recarga() })))
      .pipe(
        switchMap(({ lunes }) => {
          this.cargando.set(true);
          this.error.set(false);
          return this.registro.semana(lunes).pipe(
            map((semana) => ({ semana })),
            catchError(() => of({ semana: null })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ semana }) => {
        if (semana) this.respuesta.set(semana);
        else this.error.set(true);
        this.cargando.set(false);
      });
  }

  protected cargar(): void {
    this.lunesActual.set(lunesDe(Date.now()));
    this.recarga.update((n) => n + 1);
  }

  protected irA(desplazamiento: number): void {
    this.lunesActual.set(lunesDe(Date.now()));
    const destino = sumarDias(this.lunes(), 7 * desplazamiento);
    void this.router.navigate([], {
      queryParams: { semana: destino === this.lunesActual() ? null : destino },
      replaceUrl: true,
    });
  }

  protected confirmar(): void {
    this.confirmando.set(true);
    this.registro.confirmar(this.lunes()).subscribe({
      next: () => {
        this.confirmando.set(false);
        this.modalConfirmar.set(false);
        this.toast.exito('Guardamos la fecha y hora de tu confirmación.', 'Semana confirmada');
        this.cargar();
      },
      error: (e: unknown) => {
        this.confirmando.set(false);
        this.modalConfirmar.set(false);
        if (e instanceof HttpErrorResponse && e.status === 409) {
          this.toast.error(apiErrorDe(e)?.mensaje ?? 'No se pudo confirmar.', 'No se confirmó');
        }
        this.cargar();
      },
    });
  }

  protected solicitarDia(dia: DiaRegistro): void {
    this.diaSolicitud.set(dia.fecha);
    this.modalSolicitud.set(true);
  }

  protected resumenDia(dia: DiaRegistro): string {
    if (!dia.checadas.length) return 'Sin checadas';
    const entrada = dia.checadas.find((c) => c.tipo === 'ENTRADA');
    const salida = [...dia.checadas].reverse().find((c) => c.tipo === 'SALIDA');
    return `${entrada ? horaMx(entrada.ts) : '—'} – ${salida ? horaMx(salida.ts) : dia.abierta && !dia.abiertaVencida ? 'en curso' : 'sin salida'}`;
  }

  protected esFuturo(dia: DiaRegistro): boolean {
    return inicioDiaMx(dia.fecha).getTime() > Date.now();
  }
}
