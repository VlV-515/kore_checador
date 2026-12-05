import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { Area, EstadoSolicitud, Lista, PersonaAdmin, Solicitud } from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import { PersonasService } from '../../../core/services/personas.service';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { fechaHoraMx } from '../../../core/utils/fechas-mx';
import {
  KBadge,
  KButton,
  KCelda,
  KPagination,
  KSelect,
  KSelectOption,
  KTable,
  KTableColumna,
} from '../../../shared/k-components';
import { ESTADO_SOLICITUD, TIPO_CHECADA } from '../../../shared/presentacion/checadas';
import { RevisarSolicitud } from './revisar-solicitud';

const TAMANO_PAGINA = 10;
const TODAS = 'todas';
const ESTADOS: EstadoSolicitud[] = ['pendiente', 'aprobada', 'rechazada'];

/** Solicitudes de corrección para la administración: filtrar por estado y revisar (aprobar o rechazar). */
@Component({
  selector: 'app-solicitudes-admin',
  imports: [
    ReactiveFormsModule,
    KBadge,
    KButton,
    KCelda,
    KPagination,
    KSelect,
    KTable,
    RevisarSolicitud,
  ],
  templateUrl: './solicitudes-admin.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolicitudesAdmin {
  private readonly servicio = inject(SolicitudesService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');

  /** Query param `?estado=` (por defecto, pendientes). */
  readonly estado = input<string>();

  protected readonly tipos = TIPO_CHECADA;
  protected readonly estados = ESTADO_SOLICITUD;
  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly tamanoPagina = TAMANO_PAGINA;
  protected readonly columnas: KTableColumna[] = [
    { clave: 'persona', titulo: 'Persona' },
    { clave: 'correccion', titulo: 'Corrección' },
    { clave: 'estado', titulo: 'Estado' },
    { clave: 'acciones', titulo: 'Acciones', tituloOculto: true, alinear: 'fin' },
  ];
  protected readonly opcionesEstado: KSelectOption<string>[] = [
    { label: 'Pendientes', value: 'pendiente' },
    { label: 'Aprobadas', value: 'aprobada' },
    { label: 'Rechazadas', value: 'rechazada' },
    { label: 'Todas', value: TODAS },
  ];

  protected readonly filtro = computed<string>(() => {
    const e = this.estado();
    return e === TODAS || ESTADOS.includes(e as EstadoSolicitud) ? (e as string) : 'pendiente';
  });
  protected readonly control = new FormControl<string>('pendiente', { nonNullable: true });

  protected readonly pagina = signal(1);
  private readonly recarga = signal(0);
  private readonly respuesta = signal<{ filtro: string; lista: Lista<Solicitud> } | null>(null);
  /** Lista solo si corresponde al filtro actual (si falla otro filtro no se muestran datos de uno distinto). */
  protected readonly lista = computed(() => {
    const r = this.respuesta();
    return r && r.filtro === this.filtro() ? r.lista : null;
  });
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);

  private readonly personas = signal<PersonaAdmin[]>([]);
  private readonly areas = signal<Area[]>([]);
  protected readonly personaDe = computed(() => {
    const mapa = new Map(this.personas().map((p) => [p.id, p]));
    return (id: string) => mapa.get(id);
  });
  protected readonly areaDe = computed(() => {
    const mapa = new Map(this.areas().map((a) => [a.id, a.nombre]));
    return (id: string | undefined) => (id ? (mapa.get(id) ?? '') : '');
  });

  protected readonly revisando = signal<Solicitud | null>(null);
  protected readonly drawerAbierto = signal(false);
  private enfocarTitulo = false;

  constructor() {
    // Catálogos para mostrar nombres (máximo 100 personas por página del contrato).
    inject(PersonasService)
      .listar({ tamanoPagina: 100 })
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (l) => this.personas.set(l.items), error: () => this.personas.set([]) });
    inject(AreasService)
      .listar()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (a) => this.areas.set(a), error: () => this.areas.set([]) });

    toObservable(computed(() => ({ e: this.filtro(), p: this.pagina(), r: this.recarga() })))
      .pipe(
        switchMap(({ e, p }) => {
          this.control.setValue(e, { emitEvent: false });
          this.cargando.set(true);
          return this.servicio
            .listar({
              estado: e === TODAS ? undefined : (e as EstadoSolicitud),
              pagina: p,
              tamanoPagina: TAMANO_PAGINA,
            })
            .pipe(
              map((l): { e: string; l: Lista<Solicitud> | null } => ({ e, l })),
              catchError(() => of({ e, l: null })),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ e, l }) => {
        if (l && !l.items.length && l.total > 0 && this.pagina() > 1) {
          this.pagina.set(Math.ceil(l.total / TAMANO_PAGINA));
          return;
        }
        this.cargando.set(false);
        this.error.set(!l);
        if (l) this.respuesta.set({ filtro: e, lista: l });
        if (this.enfocarTitulo) {
          this.enfocarTitulo = false;
          afterNextRender(() => this.titulo().nativeElement.focus(), { injector: this.injector });
        }
      });
  }

  protected filtrar(valor: unknown): void {
    this.pagina.set(1);
    void this.router.navigate([], {
      queryParams: { estado: valor === 'pendiente' ? null : valor },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected recargar(): void {
    this.recarga.update((n) => n + 1);
  }

  protected revisar(s: Solicitud): void {
    this.revisando.set(s);
    this.drawerAbierto.set(true);
  }

  protected alResolver(): void {
    this.enfocarTitulo = true;
    this.recargar();
  }

  protected tipoDe(s: Solicitud) {
    return TIPO_CHECADA[s.tipo];
  }

  protected estadoDe(s: Solicitud) {
    return ESTADO_SOLICITUD[s.estado];
  }
}
