import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { apiErrorDe } from '../../../core/http/error.interceptor';
import {
  Area,
  ChecadaRegistro,
  DiaRegistro,
  PersonaAdmin,
  RegistroPersona,
  RegistrosPeriodo,
} from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import { PersonasService } from '../../../core/services/personas.service';
import { RegistrosService } from '../../../core/services/registros.service';
import { descargarArchivo } from '../../../core/utils/descargar';
import {
  diaClaveMx,
  diaCortoClave,
  fechaCortaClave,
  fechaHoraMx,
  horaMx,
} from '../../../core/utils/fechas-mx';
import { formatoHHMM } from '../../../core/utils/horas';
import {
  KBadge,
  KButton,
  KCard,
  KCelda,
  KIcon,
  KInput,
  KSelect,
  KSelectOption,
  KStat,
  KTable,
  KTableColumna,
  ToastService,
} from '../../../shared/k-components';
import { ESTADO_SOLICITUD, TIPO_CHECADA } from '../../../shared/presentacion/checadas';
import {
  cambioTrasConfirmar,
  nombreArchivo,
  registrosACsv,
  registrosAPdf,
} from './exportar-registros';

const TODAS = 'todas';
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_DIAS = 93;

interface Filtro {
  personaId: string;
  areaId: string;
  desde: string;
  hasta: string;
}

/** Primer día del mes (México) de una clave `YYYY-MM-DD`. */
function inicioMes(clave: string): string {
  return `${clave.slice(0, 7)}-01`;
}

/** `YYYY-MM-DD` que existe en el calendario (rechaza p. ej. `2026-02-30`). */
function fechaReal(valor: string | undefined | null): valor is string {
  if (!valor || !FECHA.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000) + 1;
}

/** Registros por persona y periodo con sus correcciones; exporta lo consultado a CSV o PDF. */
@Component({
  selector: 'app-registros',
  imports: [
    ReactiveFormsModule,
    KBadge,
    KButton,
    KCard,
    KCelda,
    KIcon,
    KInput,
    KSelect,
    KStat,
    KTable,
  ],
  templateUrl: './registros.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Registros {
  private readonly router = inject(Router);
  private readonly servicio = inject(RegistrosService);
  private readonly toast = inject(ToastService);

  /** Query params. */
  readonly persona = input<string>();
  readonly area = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();

  protected readonly formatoHHMM = formatoHHMM;
  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly horaMx = horaMx;
  protected readonly diaCorto = diaCortoClave;
  protected readonly tipos = TIPO_CHECADA;
  protected readonly estadosSolicitud = ESTADO_SOLICITUD;
  protected readonly hoy = signal(diaClaveMx(new Date()));

  protected readonly columnasResumen: KTableColumna[] = [
    { clave: 'persona', titulo: 'Persona' },
    { clave: 'dias', titulo: 'Días', alinear: 'fin', ocultarEnMovil: true },
    { clave: 'horas', titulo: 'Horas', alinear: 'fin' },
    { clave: 'semanas', titulo: 'Semanas confirmadas', ocultarEnMovil: true },
    { clave: 'acciones', titulo: 'Acciones', tituloOculto: true, alinear: 'fin' },
  ];
  protected readonly columnasDias: KTableColumna[] = [
    { clave: 'fecha', titulo: 'Fecha' },
    { clave: 'checadas', titulo: 'Checadas' },
    { clave: 'horas', titulo: 'Horas', alinear: 'fin' },
  ];

  private readonly personas = signal<PersonaAdmin[]>([]);
  private readonly areas = signal<Area[]>([]);
  protected readonly opcionesPersona = computed<KSelectOption<string>[]>(() => [
    { label: 'Todas', value: TODAS },
    ...this.personas()
      .filter((p) => p.estado !== 'invitado')
      .map((p) => ({ label: p.estado === 'baja' ? `${p.nombre} (baja)` : p.nombre, value: p.id })),
  ]);
  protected readonly opcionesArea = computed<KSelectOption<string>[]>(() => [
    { label: 'Todas', value: TODAS },
    ...this.areas().map((a) => ({ label: a.nombre, value: a.id })),
  ]);

  /** Filtro vigente según la URL (con valores por defecto: mes en curso). */
  protected readonly filtro = computed<Filtro>(() => {
    const hoy = this.hoy();
    const desde = this.desde();
    const hasta = this.hasta();
    return {
      personaId: this.persona() || TODAS,
      areaId: this.area() || TODAS,
      desde: fechaReal(desde) ? desde : inicioMes(hoy),
      hasta: fechaReal(hasta) ? hasta : hoy,
    };
  });
  /** Error del periodo detectado antes de pedirlo. */
  protected readonly errorPeriodo = computed(() => {
    const { desde, hasta } = this.filtro();
    const dias = diasEntre(desde, hasta);
    if (Number.isNaN(dias)) return 'Revisa las fechas.';
    if (dias < 1) return 'La fecha final debe ser igual o posterior a la inicial.';
    if (dias > MAX_DIAS) return `El periodo es de máximo ${MAX_DIAS} días.`;
    return null;
  });

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    personaId: [TODAS],
    areaId: [TODAS],
    desde: [''],
    hasta: [''],
  });

  private readonly recarga = signal(0);
  /** Hay una fecha vacía o inválida en el formulario (no se aplicó). */
  protected readonly fechaIncompleta = signal(false);
  private readonly tituloRef = viewChild<ElementRef<HTMLElement>>('encabezado');
  private readonly injector = inject(Injector);
  private readonly respuesta = signal<{ clave: string; datos: RegistrosPeriodo } | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly clave = computed(() => JSON.stringify(this.filtro()));
  /** Datos solo si corresponden al filtro actual. */
  protected readonly datos = computed(() => {
    const r = this.respuesta();
    return r && r.clave === this.clave() ? r.datos : null;
  });
  /** Últimos datos recibidos (se muestran atenuados mientras carga otro filtro). */
  protected readonly mostrados = computed(() => this.respuesta()?.datos ?? null);
  protected readonly detalle = computed<RegistroPersona | null>(() => {
    const d = this.mostrados();
    const id = this.filtro().personaId;
    return id !== TODAS && d?.personas.length === 1 && d.personas[0].personaId === id
      ? d.personas[0]
      : null;
  });
  protected readonly totalMinutos = computed(
    () => this.mostrados()?.personas.reduce((s, p) => s + p.minutosTotales, 0) ?? 0,
  );
  protected readonly titulo = computed(() => {
    const { desde, hasta } = this.filtro();
    return `${fechaCortaClave(desde, true)} – ${fechaCortaClave(hasta, true)}`;
  });

  constructor() {
    inject(PersonasService)
      .listar({ tamanoPagina: 100 })
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (l) => this.personas.set(l.items), error: () => this.personas.set([]) });
    inject(AreasService)
      .listar()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (a) => this.areas.set(a), error: () => this.areas.set([]) });

    // La URL manda: el formulario refleja el filtro vigente.
    effect(() => {
      const f = this.filtro();
      untracked(() => {
        this.formulario.setValue(f, { emitEvent: false });
        this.fechaIncompleta.set(false);
      });
    });
    this.formulario.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed())
      .subscribe(() => this.aplicar());

    toObservable(computed(() => ({ f: this.filtro(), r: this.recarga(), e: this.errorPeriodo() })))
      .pipe(
        switchMap(({ f, e }) => {
          if (e) {
            this.cargando.set(false);
            return of(null);
          }
          this.cargando.set(true);
          this.error.set(null);
          const clave = JSON.stringify(f);
          return this.servicio
            .consultar({
              desde: f.desde,
              hasta: f.hasta,
              personaId: f.personaId === TODAS ? undefined : f.personaId,
              areaId: f.areaId === TODAS ? undefined : f.areaId,
            })
            .pipe(
              map((datos) => ({ clave, datos, falla: null as string | null })),
              catchError((err: unknown) =>
                of({
                  clave,
                  datos: null,
                  falla: apiErrorDe(err)?.mensaje ?? 'No pudimos cargar los registros.',
                }),
              ),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        if (!r) return;
        this.cargando.set(false);
        if (r.datos) this.respuesta.set({ clave: r.clave, datos: r.datos });
        this.error.set(r.falla);
      });
  }

  private navegar(f: Partial<Filtro>): Promise<boolean> {
    const actual = { ...this.filtro(), ...f };
    return this.router.navigate([], {
      queryParams: {
        persona: actual.personaId === TODAS ? null : actual.personaId,
        area: actual.areaId === TODAS ? null : actual.areaId,
        desde: actual.desde,
        hasta: actual.hasta,
      },
      replaceUrl: true,
    });
  }

  /**
   * Lleva a la URL lo que hay en el formulario. Una fecha vacía o incompleta no se aplica: se avisa y se bloquea la
   * exportación hasta completarla, para no exportar un periodo distinto al que se ve.
   */
  protected aplicar(): void {
    const v = this.formulario.getRawValue();
    this.fechaIncompleta.set(!fechaReal(v.desde) || !fechaReal(v.hasta));
    this.navegar({
      personaId: v.personaId,
      areaId: v.areaId,
      ...(fechaReal(v.desde) ? { desde: v.desde } : {}),
      ...(fechaReal(v.hasta) ? { hasta: v.hasta } : {}),
    });
  }

  protected esteMes(): void {
    this.hoy.set(diaClaveMx(new Date()));
    this.fechaIncompleta.set(false);
    this.navegar({ desde: inicioMes(this.hoy()), hasta: this.hoy() });
  }

  protected mesAnterior(): void {
    this.hoy.set(diaClaveMx(new Date()));
    this.fechaIncompleta.set(false);
    const inicio = inicioMes(this.hoy());
    const fin = new Date(Date.parse(inicio) - 86_400_000).toISOString().slice(0, 10);
    this.navegar({ desde: inicioMes(fin), hasta: fin });
  }

  protected verDetalle(r: RegistroPersona): void {
    void this.navegar({ personaId: r.personaId }).then(() => this.enfocarTitulo());
  }

  protected verTodas(): void {
    void this.navegar({ personaId: TODAS }).then(() => this.enfocarTitulo());
  }

  /** El botón que tenía el foco desaparece al cambiar de vista: el foco va al título. */
  private enfocarTitulo(): void {
    afterNextRender(() => this.tituloRef()?.nativeElement.focus(), { injector: this.injector });
  }

  protected reintentar(): void {
    this.recarga.update((n) => n + 1);
  }

  protected exportarCsv(): void {
    const d = this.datos();
    if (!d) return;
    descargarArchivo(nombreArchivo(d, 'csv'), registrosACsv(d), 'text/csv;charset=utf-8');
    this.toast.exito(
      'El archivo se abre en Excel con acentos y horas de México.',
      'CSV descargado',
    );
  }

  protected exportarPdf(): void {
    const d = this.datos();
    if (!d) return;
    const bytes = registrosAPdf(d);
    descargarArchivo(nombreArchivo(d, 'pdf'), bytes.slice().buffer, 'application/pdf');
    this.toast.exito('Incluye días, horas y confirmaciones semanales.', 'PDF descargado');
  }

  protected semanasConfirmadas(r: RegistroPersona): string {
    const total = r.semanas.length;
    const confirmadas = r.semanas.filter((s) => s.confirmadaEn).length;
    return `${confirmadas} de ${total}`;
  }

  protected diasConRegistro(r: RegistroPersona): DiaRegistro[] {
    return r.dias.filter((d) => d.checadas.length);
  }

  /** Checadas del día con las reemplazadas (toda la cadena de `corrigeA`, de la más antigua) antes de su corrección. */
  protected checadasDia(r: RegistroPersona, dia: DiaRegistro): ChecadaRegistro[] {
    const salida: ChecadaRegistro[] = [];
    for (const c of dia.checadas) {
      const registro = r.checadas.find((x) => x.id === c.id) ?? c;
      const reemplazadas: ChecadaRegistro[] = [];
      const vistas = new Set([registro.id]);
      let id = registro.corrigeA;
      while (id && !vistas.has(id)) {
        vistas.add(id);
        const original = r.checadas.find((x) => x.id === id);
        if (!original) break;
        reemplazadas.unshift(original);
        id = original.corrigeA;
      }
      salida.push(...reemplazadas, registro);
    }
    return salida;
  }

  protected readonly cambioTrasConfirmar = cambioTrasConfirmar;

  protected tipoDe(c: ChecadaRegistro) {
    return TIPO_CHECADA[c.tipo];
  }

  protected notasDia(d: DiaRegistro): string[] {
    const notas: string[] = [];
    if (d.abiertaVencida) notas.push('Abierta sin salida');
    else if (d.abierta) notas.push('En curso');
    if (d.incompleta) notas.push('Sin salida');
    return notas;
  }

  protected fechaSemana(clave: string): string {
    return fechaCortaClave(clave, true);
  }

  protected estadoSolicitud(e: keyof typeof ESTADO_SOLICITUD) {
    return ESTADO_SOLICITUD[e];
  }
}
