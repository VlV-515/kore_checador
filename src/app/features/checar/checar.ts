import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { apiErrorDe } from '../../core/http/error.interceptor';
import { Checada, JornadaHoy, TipoChecada } from '../../core/models';
import { ChecadasService } from '../../core/services/checadas.service';
import { diaClaveMx, fechaHoraMx, fechaLargaMx, fechaMx, horaMx } from '../../core/utils/fechas-mx';
import { agruparJornadas, formatoHHMM } from '../../core/utils/horas';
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
@Component({
  selector: 'app-checar',
  imports: [KBadge, KButton, KCard, KDrawer, KIcon, KStat, KTimeline],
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

  /** Diferencia entre la hora del servidor y la del dispositivo: el reloj muestra la del servidor. */
  private desfase = 0;
  private readonly ahoraMs = signal(Date.now());

  protected readonly reloj = computed(() => horaMx(this.ahoraMs(), true));
  protected readonly fecha = computed(() => fechaLargaMx(this.ahoraMs()));
  protected readonly estado = computed(() => ESTADO_JORNADA[this.jornada()?.estado ?? 'fuera']);

  /** Horas recalculadas cada segundo a partir de las checadas (la jornada abierta corre en vivo). */
  private readonly resumen = computed(() => {
    const j = this.jornada();
    if (!j) return null;
    const jornadas = agruparJornadas(j.checadas, this.ahoraMs());
    return {
      trabajados: jornadas.reduce((s, x) => s + x.minutosTrabajados, 0),
      comida: jornadas.reduce((s, x) => s + x.minutosComida, 0),
      abierta: jornadas.find((x) => x.abierta) ?? null,
    };
  });

  protected readonly etiquetaTrabajado = computed(() => {
    const abierta = this.resumen()?.abierta;
    return abierta && abierta.dia !== diaClaveMx(this.ahoraMs())
      ? 'Jornada abierta'
      : 'Trabajado hoy';
  });
  protected readonly trabajado = computed(() => formatoHHMM(this.resumen()?.trabajados ?? 0));
  protected readonly comida = computed(() => formatoHHMM(this.resumen()?.comida ?? 0));
  protected readonly detalleComida = computed(() =>
    this.resumen()?.comida ? 'No cuenta como trabajo' : 'Sin comida',
  );
  protected readonly entrada = computed(() => {
    const abierta = this.resumen()?.abierta;
    const primera = abierta?.checadas[0] ?? this.jornada()?.checadas[0];
    return primera ? horaMx(primera.ts) : '—';
  });

  /** Jornada abierta desde otro día o por más de 12 h: se avisa para corregirla. */
  protected readonly alertaJornada = computed(() => {
    const abierta = this.resumen()?.abierta;
    if (!abierta) return null;
    const inicio = new Date(abierta.checadas[0].ts).getTime();
    const horas = (this.ahoraMs() - inicio) / 3_600_000;
    if (horas < HORAS_JORNADA_LARGA) return null;
    return `Tu jornada sigue abierta desde el ${fechaMx(inicio)} a las ${horaMx(inicio)} (${Math.floor(horas)} h). Registra tu salida o pide una corrección.`;
  });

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
    const intervalo = setInterval(() => this.ahoraMs.set(Date.now() + this.desfase), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(intervalo));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.checadas.hoy().subscribe({
      next: (j) => this.aplicar(j),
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
        const api = apiErrorDe(e);
        // 409 de secuencia (u otro 4xx de negocio): el interceptor no avisa; lo hace la pantalla.
        if (api && api.codigo !== 'ERROR') this.toast.error(api.mensaje, 'No se registró');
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
    this.checadas.hoy().subscribe({
      next: (j) => {
        this.aplicar(j);
        this.enviando.set(null);
      },
      error: () => this.enviando.set(null),
    });
  }

  private aplicar(j: JornadaHoy): void {
    this.desfase = new Date(j.ahora).getTime() - Date.now();
    this.ahoraMs.set(Date.now() + this.desfase);
    this.jornada.set(j);
    this.cargando.set(false);
  }
}
