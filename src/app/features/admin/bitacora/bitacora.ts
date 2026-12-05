import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import {
  Area,
  BitacoraEntrada,
  ChecadaRota,
  EntidadBitacora,
  Lista,
  OrigenChecada,
  PersonaAdmin,
  Rol,
  TipoChecada,
  VerificacionIntegridad,
} from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import { BitacoraService } from '../../../core/services/bitacora.service';
import { PersonasService } from '../../../core/services/personas.service';
import { diaClaveMx, fechaHoraMx } from '../../../core/utils/fechas-mx';
import { formatoHHMM } from '../../../core/utils/horas';
import {
  KBadge,
  KButton,
  KCelda,
  KIcon,
  KInput,
  KPagination,
  KSelect,
  KSelectOption,
  KTable,
  KTableColumna,
  ToastService,
} from '../../../shared/k-components';
import {
  ACCION_BITACORA,
  CAMPO_BITACORA,
  ENTIDAD_BITACORA,
} from '../../../shared/presentacion/bitacora';
import {
  ESTADO_SOLICITUD,
  ORIGEN_CHECADA,
  TIPO_CHECADA,
} from '../../../shared/presentacion/checadas';
import { ESTADO_PERSONA, ROL_PERSONA } from '../../../shared/presentacion/personas';

const TAMANO_PAGINA = 20;
const TODOS = 'todos';
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
/** Estados de persona y de solicitud con su etiqueta (los dos aparecen como `estado`). */
const ESTADOS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(ESTADO_PERSONA).map(([k, v]) => [k, v.label])),
  ...Object.fromEntries(Object.entries(ESTADO_SOLICITUD).map(([k, v]) => [k, v.label])),
};

interface Filtro {
  actorId: string;
  entidad: string;
  desde: string;
  hasta: string;
}

/** `YYYY-MM-DD` que existe en el calendario. */
function fechaReal(valor: string | undefined | null): valor is string {
  if (!valor || !FECHA.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

/** Bitácora de auditoría con filtros por persona, entidad y periodo; verificación de la cadena de checadas. */
@Component({
  selector: 'app-bitacora',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    KBadge,
    KButton,
    KCelda,
    KIcon,
    KInput,
    KPagination,
    KSelect,
    KTable,
  ],
  templateUrl: './bitacora.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BitacoraPagina {
  private readonly servicio = inject(BitacoraService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resultadoRef = viewChild<ElementRef<HTMLElement>>('resultado');

  /** Query params (`withComponentInputBinding`). */
  readonly actor = input<string>();
  readonly entidad = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();

  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly tamanoPagina = TAMANO_PAGINA;
  protected readonly columnas: KTableColumna[] = [
    { clave: 'fecha', titulo: 'Fecha y hora' },
    { clave: 'actor', titulo: 'Quién', ocultarEnMovil: true },
    { clave: 'accion', titulo: 'Acción' },
    { clave: 'detalle', titulo: 'Detalle', ocultarEnMovil: true },
  ];

  private readonly personas = signal<PersonaAdmin[]>([]);
  private readonly catalogoListo = signal(false);
  private readonly areas = signal<Area[]>([]);
  protected readonly opcionesPersona = computed<KSelectOption<string>[]>(() => [
    { label: 'Todas', value: TODOS },
    ...this.personas().map((p) => ({
      label: p.estado === 'baja' ? `${p.nombre} (baja)` : p.nombre,
      value: p.id,
    })),
  ]);
  protected readonly opcionesEntidad: KSelectOption<string>[] = [
    { label: 'Todas', value: TODOS },
    ...(Object.keys(ENTIDAD_BITACORA) as EntidadBitacora[]).map((e) => ({
      label: ENTIDAD_BITACORA[e].label,
      value: e,
    })),
  ];

  protected readonly filtro = computed<Filtro>(
    () => {
      const entidad = this.entidad();
      const actor = this.actor();
      // Un id que no está en el catálogo (enlace viejo o mal escrito) se ignora en lugar de dejar la pantalla en error.
      const conocido =
        !actor || !this.catalogoListo() || this.personas().some((p) => p.id === actor);
      return {
        actorId: actor && conocido ? actor : TODOS,
        entidad: entidad && entidad in ENTIDAD_BITACORA ? entidad : TODOS,
        desde: fechaReal(this.desde()) ? (this.desde() as string) : '',
        hasta: fechaReal(this.hasta()) ? (this.hasta() as string) : '',
      };
      // Igual por valor: cargar el catálogo no debe repetir la consulta si el filtro no cambió.
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );
  protected readonly errorPeriodo = computed(() => {
    const { desde, hasta } = this.filtro();
    return desde && hasta && hasta < desde
      ? 'La fecha final debe ser igual o posterior a la inicial.'
      : null;
  });
  protected readonly hayFiltros = computed(() => {
    const f = this.filtro();
    return f.actorId !== TODOS || f.entidad !== TODOS || !!f.desde || !!f.hasta;
  });

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    actorId: [TODOS],
    entidad: [TODOS],
    desde: [''],
    hasta: [''],
  });

  protected readonly pagina = signal(1);
  private readonly recarga = signal(0);
  private readonly clave = computed(() => JSON.stringify({ f: this.filtro(), p: this.pagina() }));
  private readonly respuesta = signal<{ clave: string; lista: Lista<BitacoraEntrada> } | null>(
    null,
  );
  /** Lista solo si corresponde al filtro vigente. */
  protected readonly lista = computed(() => {
    const r = this.respuesta();
    return r && r.clave === this.clave() ? r.lista : null;
  });
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);

  protected readonly verificando = signal(false);
  protected readonly verificacion = signal<VerificacionIntegridad | null>(null);

  protected readonly nombreArea = computed(() => {
    const mapa = new Map(this.areas().map((a) => [a.id, a.nombre]));
    return (id: string) => mapa.get(id) ?? id;
  });
  protected readonly nombrePersona = computed(() => {
    const mapa = new Map(this.personas().map((p) => [p.id, p.nombre]));
    return (id: string) => mapa.get(id) ?? id;
  });

  constructor() {
    inject(PersonasService)
      .listar({ tamanoPagina: 100, orden: 'nombre' })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (l) => {
          this.personas.set(l.items);
          this.catalogoListo.set(true);
        },
        error: () => this.personas.set([]),
      });
    inject(AreasService)
      .listar()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (a) => this.areas.set(a), error: () => this.areas.set([]) });

    // La URL manda: el formulario refleja el filtro y un filtro nuevo vuelve a la página 1.
    effect(() => {
      const f = this.filtro();
      untracked(() => {
        this.formulario.setValue(f, { emitEvent: false });
        this.pagina.set(1);
      });
    });
    this.formulario.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed())
      .subscribe(() => this.aplicar());

    toObservable(
      computed(() => ({
        f: this.filtro(),
        p: this.pagina(),
        r: this.recarga(),
        e: this.errorPeriodo(),
      })),
    )
      .pipe(
        switchMap(({ f, p, e }) => {
          if (e) {
            this.cargando.set(false);
            return of(null);
          }
          this.cargando.set(true);
          const clave = JSON.stringify({ f, p });
          return this.servicio
            .listar({
              actorId: f.actorId === TODOS ? undefined : f.actorId,
              entidad: f.entidad === TODOS ? undefined : (f.entidad as EntidadBitacora),
              desde: f.desde || undefined,
              hasta: f.hasta || undefined,
              pagina: p,
              tamanoPagina: TAMANO_PAGINA,
            })
            .pipe(
              map((lista) => ({ clave, lista: lista as Lista<BitacoraEntrada> | null })),
              catchError(() => of({ clave, lista: null })),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        if (!r) return;
        const l = r.lista;
        if (l && !l.items.length && l.total > 0 && this.pagina() > 1) {
          this.pagina.set(Math.ceil(l.total / TAMANO_PAGINA));
          return;
        }
        this.cargando.set(false);
        this.error.set(!l);
        if (l) this.respuesta.set({ clave: r.clave, lista: l });
      });
  }

  /** Lleva a la URL lo que hay en el formulario (las fechas incompletas se ignoran). */
  protected aplicar(): void {
    const v = this.formulario.getRawValue();
    void this.router.navigate([], {
      queryParams: {
        actor: v.actorId === TODOS ? null : v.actorId,
        entidad: v.entidad === TODOS ? null : v.entidad,
        desde: fechaReal(v.desde) ? v.desde : null,
        hasta: fechaReal(v.hasta) ? v.hasta : null,
      },
      replaceUrl: true,
    });
  }

  protected limpiar(): void {
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  protected reintentar(): void {
    this.recarga.update((n) => n + 1);
  }

  protected verificar(): void {
    if (this.verificando()) return;
    this.verificando.set(true);
    this.servicio
      .verificar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (v) => {
          this.verificando.set(false);
          this.verificacion.set(v);
          // La verificación queda en la bitácora: se recarga para mostrarla.
          this.recarga.update((n) => n + 1);
          afterNextRender(() => this.resultadoRef()?.nativeElement.focus(), {
            injector: this.injector,
          });
        },
        error: (e: unknown) => {
          this.verificando.set(false);
          if (esFallaTransitoria(e)) return;
          this.toast.error(
            apiErrorDe(e)?.mensaje ?? 'No se pudo verificar la integridad.',
            'Sin verificar',
          );
        },
      });
  }

  /** Día de la checada rota, para abrir sus registros. */
  protected diaDe(r: ChecadaRota): string {
    return diaClaveMx(r.ts);
  }

  protected accionDe(e: BitacoraEntrada) {
    return ACCION_BITACORA[e.accion] ?? { label: e.accion, tono: 'neutral' as const };
  }

  protected entidadDe(e: BitacoraEntrada): string {
    return ENTIDAD_BITACORA[e.entidad]?.label ?? e.entidad;
  }

  /** Cambios legibles: `Campo: antes → después` (o solo el valor si no había antes). */
  protected detalle(e: BitacoraEntrada): string[] {
    const antes = e.antes ?? {};
    const despues = e.despues ?? {};
    const campos = [...new Set([...Object.keys(antes), ...Object.keys(despues)])];
    return campos.map((campo) => {
      const nombre = CAMPO_BITACORA[campo] ?? campo;
      const nuevo = this.valor(campo, despues[campo]);
      if (!(campo in antes)) return `${nombre}: ${nuevo}`;
      const viejo = this.valor(campo, antes[campo]);
      return campo in despues ? `${nombre}: ${viejo} → ${nuevo}` : `${nombre}: ${viejo}`;
    });
  }

  private valor(campo: string, v: unknown): string {
    if (v === null || v === undefined || v === '') return '—';
    if (typeof v === 'boolean') return campo === 'ok' ? (v ? 'íntegra' : 'rota') : v ? 'Sí' : 'No';
    if (Array.isArray(v)) return v.length ? v.join(', ') : 'ninguna';
    if (typeof v === 'number') {
      if (campo === 'minutosTotales') return `${formatoHHMM(v)} h`;
      if (campo === 'limiteSemanalHoras' || campo === 'alertaJornadaHoras') return `${v} h`;
      if (campo === 'retencionAnios') return `${v} años`;
      return String(v);
    }
    if (typeof v === 'string') {
      if (campo === 'areaId') return this.nombreArea()(v);
      if (campo === 'tipo' && v in TIPO_CHECADA) return TIPO_CHECADA[v as TipoChecada].label;
      if (campo === 'origen' && v in ORIGEN_CHECADA) return ORIGEN_CHECADA[v as OrigenChecada];
      if (campo === 'rol' && v in ROL_PERSONA) return ROL_PERSONA[v as Rol];
      if (campo === 'estado') return ESTADOS[v] ?? v;
      if (campo === 'personaId') return this.nombrePersona()(v);
      if (ISO.test(v)) return fechaHoraMx(v);
      return v;
    }
    return JSON.stringify(v);
  }
}
