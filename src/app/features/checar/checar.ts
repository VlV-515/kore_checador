import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent } from 'rxjs';
import { apiErrorDe } from '../../core/http/error.interceptor';
import { Checada, JornadaHoy, TipoChecada } from '../../core/models';
import { ChecadasService } from '../../core/services/checadas.service';
import { SincronizacionService } from '../../core/services/sincronizacion.service';
import { diaClaveMx, fechaHoraMx, fechaLargaMx, fechaMx, horaMx } from '../../core/utils/fechas-mx';
import { formatoHHMM } from '../../core/utils/horas';
import {
  KBadge,
  KButton,
  KCard,
  KDrawer,
  KIcon,
  KStat,
  KTimeline,
  KTimelineItem,
  ToastService,
} from '../../shared/k-components';
import { ESTADO_JORNADA, ORIGEN_CHECADA, TIPO_CHECADA } from '../../shared/presentacion/checadas';
import { environment } from '../../../environments/environment';

/** Umbral de alerta de jornada abierta (configurable en la Entrega 7). */
const HORAS_JORNADA_LARGA = 12;

/** Home del empleado: reloj con la hora del servidor, botón con la acción válida, horas del día y timeline. */
import { NuevaSolicitud } from '../solicitudes/nueva-solicitud/nueva-solicitud';

@Component({
  selector: 'app-checar',
  imports: [KBadge, KButton, KCard, KDrawer, KIcon, KStat, KTimeline, NuevaSolicitud],
  templateUrl: './checar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checar {
  private readonly checadas = inject(ChecadasService);
  private readonly toast = inject(ToastService);

  protected readonly demo = environment.demo;
  protected readonly tipos = TIPO_CHECADA;
  protected readonly todosLosTipos = Object.keys(TIPO_CHECADA) as TipoChecada[];
  protected readonly origenes = ORIGEN_CHECADA;
  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly horaMx = horaMx;

  protected readonly jornada = signal<JornadaHoy | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly enviando = signal<TipoChecada | null>(null);
  protected readonly seleccionada = signal<Checada | null>(null);
  protected readonly detalleAbierto = signal(false);
  protected readonly modalSolicitud = signal(false);

  /** Diferencia entre la hora del servidor y la del dispositivo: el reloj muestra la del servidor. */
  private desfase = 0;
  private readonly ahoraMs = signal(Date.now());

  protected readonly reloj = computed(() => horaMx(this.ahoraMs(), true));
  protected readonly fecha = computed(() => fechaLargaMx(this.minuto() * 60_000));
  protected readonly estado = computed(() => ESTADO_JORNADA[this.jornada()?.estado ?? 'fuera']);

  /** Minuto actual del servidor: lo que no necesita el segundo se recalcula una vez por minuto. */
  private readonly minuto = computed(() => Math.floor(this.ahoraMs() / 60_000));

  /** ENTRADA de la jornada en curso (si la hay). */
  private readonly entradaAbierta = computed(() => {
    const j = this.jornada();
    if (!j || j.estado === 'fuera') return null;
    return [...j.checadas].reverse().find((c) => c.tipo === 'ENTRADA') ?? null;
  });

  /**
   * Horas: parte de los minutos que calculó el servidor (`JornadaHoy`) y solo suma el tramo en curso
   * desde la respuesta; la regla de negocio vive en el servidor.
   */
  private readonly resumen = computed(() => {
    const j = this.jornada();
    if (!j) return null;
    const enCurso = Math.max(0, (this.ahoraMs() - new Date(j.ahora).getTime()) / 60_000);
    return {
      trabajados: j.minutosTrabajados + (j.estado === 'en_jornada' ? enCurso : 0),
      comida: j.minutosComida + (j.estado === 'en_comida' ? enCurso : 0),
    };
  });

  protected readonly etiquetaTrabajado = computed(() => {
    this.minuto();
    const entrada =
      this.entradaAbierta() ?? this.jornada()?.checadas.find((c) => c.tipo === 'ENTRADA');
    if (!entrada || diaClaveMx(entrada.ts) === diaClaveMx(this.ahoraMs())) return 'Trabajado hoy';
    return this.entradaAbierta()
      ? 'Jornada abierta'
      : `Jornada del ${fechaMx(entrada.ts).slice(0, 6)}`;
  });
  protected readonly trabajado = computed(() => formatoHHMM(this.resumen()?.trabajados ?? 0));
  protected readonly comida = computed(() => formatoHHMM(this.resumen()?.comida ?? 0));
  protected readonly detalleComida = computed(() =>
    this.jornada()?.minutosComida || this.jornada()?.estado === 'en_comida'
      ? 'No cuenta como trabajo'
      : 'Sin comida',
  );
  protected readonly entrada = computed(() => {
    const primera =
      this.entradaAbierta() ??
      [...(this.jornada()?.checadas ?? [])].reverse().find((c) => c.tipo === 'ENTRADA');
    return primera ? horaMx(primera.ts) : '—';
  });

  /** Jornada abierta por más de 12 h: se avisa para corregirla (texto estable: no se re-anuncia cada hora). */
  protected readonly alertaJornada = computed(() => {
    const minuto = this.minuto();
    const entrada = this.entradaAbierta();
    if (!entrada) return null;
    const inicio = new Date(entrada.ts).getTime();
    if (minuto * 60_000 - inicio < HORAS_JORNADA_LARGA * 3_600_000) return null;
    return `Tu jornada sigue abierta desde el ${fechaMx(inicio)} a las ${horaMx(inicio)}. Registra tu salida o pide una corrección.`;
  });

  protected readonly horaAccesible = computed(() => horaMx(this.minuto() * 60_000));
  protected readonly horaIso = computed(() => new Date(this.minuto() * 60_000).toISOString());

  protected readonly items = computed<KTimelineItem[]>(() => {
    const lista = this.jornada()?.checadas ?? [];
    const abierta = this.jornada()?.estado !== 'fuera';
    const hoy = diaClaveMx(this.jornada()?.ahora ?? Date.now());
    return lista.map((c, i) => ({
      id: c.id,
      titulo: TIPO_CHECADA[c.tipo].label,
      // Una jornada abierta de otro día muestra también la fecha.
      fecha:
        diaClaveMx(c.ts) === hoy ? horaMx(c.ts) : `${fechaMx(c.ts).slice(0, 6)} ${horaMx(c.ts)}`,
      descripcion: `${ORIGEN_CHECADA[c.origen]} · ${c.ip}`,
      icon: TIPO_CHECADA[c.tipo].icon,
      tono: TIPO_CHECADA[c.tipo].tono,
      activo: abierta && i === lista.length - 1,
    }));
  });

  constructor() {
    // Tic alineado al cambio de segundo del servidor (setTimeout encadenado, sin deriva).
    let temporizador: ReturnType<typeof setTimeout>;
    const tic = () => {
      const ahora = Date.now() + this.desfase;
      this.ahoraMs.set(ahora);
      temporizador = setTimeout(tic, 1000 - (ahora % 1000) + 5);
    };
    tic();
    inject(DestroyRef).onDestroy(() => clearTimeout(temporizador));
    this.cargar();

    // Checadas hechas por otro canal (chat) o en otra pestaña: se recarga sin parpadeo al avisar o al volver.
    const sincronizacion = inject(SincronizacionService);
    let primera = true;
    effect(() => {
      sincronizacion.cambios();
      if (primera) {
        primera = false;
        return;
      }
      untracked(() => this.recargarTras());
    });
    const documento = inject(DOCUMENT);
    fromEvent(documento, 'visibilitychange')
      .pipe(
        filter(() => documento.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.recargarTras());
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    const enviado = Date.now();
    this.checadas.hoy().subscribe({
      next: (j) => this.aplicar(j, enviado),
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  protected registrar(tipo: TipoChecada): void {
    if (this.enviando()) return;
    this.enviando.set(tipo);
    this.checadas.registrar(tipo).subscribe({
      next: (c) => {
        this.toast.exito(`${TIPO_CHECADA[tipo].pasado} a las ${horaMx(c.ts)}.`);
        this.recargarTras();
      },
      error: (e: unknown) => {
        // Solo errores de negocio (409 secuencia, 422): 401/403/5xx ya los avisa el interceptor.
        if (e instanceof HttpErrorResponse && (e.status === 409 || e.status === 422)) {
          this.toast.error(apiErrorDe(e)?.mensaje ?? 'No se pudo registrar.', 'No se registró');
        }
        this.recargarTras();
      },
    });
  }

  protected verDetalle(item: KTimelineItem): void {
    const checada = this.jornada()?.checadas.find((c) => c.id === item.id) ?? null;
    this.seleccionada.set(checada);
    this.detalleAbierto.set(!!checada);
  }

  private recargarTras(): void {
    const enviado = Date.now();
    this.checadas.hoy().subscribe({
      next: (j) => {
        this.aplicar(j, enviado);
        this.enviando.set(null);
      },
      error: () => this.enviando.set(null),
    });
  }

  private aplicar(j: JornadaHoy, enviado: number): void {
    // Desfase con el servidor compensando la mitad del viaje de ida y vuelta.
    const recibido = Date.now();
    this.desfase = new Date(j.ahora).getTime() + (recibido - enviado) / 2 - recibido;
    this.ahoraMs.set(Date.now() + this.desfase);
    this.jornada.set(j);
    this.cargando.set(false);
  }

  protected solicitarCorreccion(): void {
    this.detalleAbierto.set(false);
    this.modalSolicitud.set(true);
  }
}
