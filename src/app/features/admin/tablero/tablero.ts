import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, filter, fromEvent, interval, map, merge, of, switchMap } from 'rxjs';
import { Area, EstadoJornada, PersonaTablero, Tablero as DatosTablero } from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import { TableroService } from '../../../core/services/tablero.service';
import { fechaHoraMx, fechaLargaMx, horaMx } from '../../../core/utils/fechas-mx';
import { formatoHHMM, formatoHoras } from '../../../core/utils/horas';
import {
  KAvatar,
  KBadge,
  KButton,
  KCard,
  KDrawer,
  KIcon,
  KProgress,
  KSelect,
  KSelectOption,
  KStat,
} from '../../../shared/k-components';
import { ESTADO_JORNADA } from '../../../shared/presentacion/checadas';
import { TIPO_ALERTA } from '../../../shared/presentacion/tablero';

/** Cada cuánto se actualiza solo (con la pestaña visible). */
export const REFRESCO_MS = 30_000;
const ORDEN_ESTADO: Record<EstadoJornada, number> = { en_jornada: 0, en_comida: 1, fuera: 2 };
const TODAS = 'todas';

/** Tablero del admin: quién está en jornada, en comida o fuera ahora, KPIs, alertas y filtro por área. */
@Component({
  selector: 'app-tablero',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    KAvatar,
    KBadge,
    KButton,
    KCard,
    KDrawer,
    KIcon,
    KProgress,
    KSelect,
    KStat,
  ],
  templateUrl: './tablero.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tablero {
  private readonly tablero = inject(TableroService);
  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);

  /** Query params: `?area=a-scm` filtra; `?persona=p-003` abre su detalle. */
  readonly area = input<string>();
  readonly persona = input<string>();

  protected readonly estados = ESTADO_JORNADA;
  protected readonly alertasPresentacion = TIPO_ALERTA;
  protected readonly formatoHHMM = formatoHHMM;
  protected readonly formatoHoras = formatoHoras;
  protected readonly horaMx = horaMx;
  protected readonly fechaHoraMx = fechaHoraMx;

  protected readonly areas = signal<Area[]>([]);
  protected readonly opcionesArea = computed<KSelectOption<string>[]>(() => [
    { label: 'Todas las áreas', value: TODAS },
    ...this.areas().map((a) => ({ label: a.nombre, value: a.id })),
  ]);
  protected readonly control = new FormControl<string>(TODAS, { nonNullable: true });
  protected readonly areaId = computed(() => this.area() || null);
  private readonly recarga = signal(0);

  private readonly respuesta = signal<DatosTablero | null>(null);
  /** Solo los datos del área elegida: al cambiar el filtro no se mezclan con los anteriores. */
  protected readonly datos = computed(() => {
    const r = this.respuesta();
    return r && r.areaId === this.areaId() ? r : null;
  });
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);

  protected readonly fecha = computed(() => {
    const d = this.datos();
    return d ? fechaLargaMx(d.ahora) : '';
  });
  protected readonly personasOrdenadas = computed(() =>
    [...(this.datos()?.personas ?? [])].sort(
      (a, b) =>
        ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado] || a.nombre.localeCompare(b.nombre, 'es'),
    ),
  );
  protected readonly nombreArea = computed(() => {
    const mapa = new Map(this.areas().map((a) => [a.id, a]));
    return (id: string) => mapa.get(id)?.clave ?? '';
  });
  protected readonly seleccionada = computed<PersonaTablero | null>(
    () => this.datos()?.personas.find((p) => p.id === this.persona()) ?? null,
  );
  protected readonly alertasSeleccionada = computed(
    () => this.datos()?.alertas.filter((a) => a.personaId === this.persona()) ?? [],
  );
  protected readonly drawerAbierto = signal(false);

  constructor() {
    inject(AreasService)
      .listar()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (areas) => this.areas.set(areas), error: () => this.areas.set([]) });

    // El filtro del select sigue al query param (atrás/adelante del navegador incluido).
    toObservable(this.areaId)
      .pipe(takeUntilDestroyed())
      .subscribe((id) => this.control.setValue(id ?? TODAS, { emitEvent: false }));

    // El detalle se abre con el query param (las alertas son links).
    toObservable(computed(() => !!this.persona()))
      .pipe(takeUntilDestroyed())
      .subscribe((abierto) => this.drawerAbierto.set(abierto));

    // Se actualiza solo cada 30 s y al volver a la pestaña, sin recargar la página.
    merge(interval(REFRESCO_MS), fromEvent(this.documento, 'visibilitychange').pipe(map(() => 0)))
      .pipe(
        filter(() => this.documento.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.recarga.update((n) => n + 1));

    toObservable(computed(() => ({ areaId: this.areaId(), recarga: this.recarga() })))
      .pipe(
        switchMap(({ areaId }) => {
          this.cargando.set(true);
          return this.tablero.ver(areaId).pipe(
            map((t): DatosTablero | null => t),
            catchError(() => of(null)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((t) => {
        this.cargando.set(false);
        if (t) {
          this.respuesta.set(t);
          this.error.set(false);
        } else this.error.set(true);
      });
  }

  protected actualizar(): void {
    this.recarga.update((n) => n + 1);
  }

  protected filtrar(valor: unknown): void {
    const area = typeof valor === 'string' && valor !== TODAS ? valor : null;
    void this.router.navigate([], { queryParams: { area }, queryParamsHandling: 'merge' });
  }

  protected verPersona(id: string): void {
    void this.router.navigate([], { queryParams: { persona: id }, queryParamsHandling: 'merge' });
  }

  protected cerrarDetalle(): void {
    if (!this.persona()) return;
    void this.router.navigate([], {
      queryParams: { persona: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
