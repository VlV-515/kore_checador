import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  Observable,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { Area, EstadoPersona, Lista, PersonaAdmin, Rol } from '../../../core/models';
import { AreasService } from '../../../core/services/areas.service';
import { PersonasService } from '../../../core/services/personas.service';
import { fechaHoraMx } from '../../../core/utils/fechas-mx';
import {
  KAvatar,
  KBadge,
  KButton,
  KCelda,
  KInput,
  KMenu,
  KMenuItem,
  KModal,
  KPagination,
  KSelect,
  KSelectOption,
  KTable,
  KTableColumna,
  KTableOrden,
  ToastService,
} from '../../../shared/k-components';
import { ESTADO_PERSONA, ROL_PERSONA } from '../../../shared/presentacion/personas';
import { NavPersonas } from './nav-personas';
import { PersonaFormulario } from './persona-formulario/persona-formulario';

const TAMANO_PAGINA = 10;
const TODOS = 'todos';

type Accion = 'editar' | 'reenviar' | 'cancelar' | 'baja';

/** Personas: lista con búsqueda y filtros, invitar, reenviar o cancelar invitaciones, cambios y bajas. */
@Component({
  selector: 'app-personas',
  imports: [
    ReactiveFormsModule,
    KAvatar,
    KBadge,
    KButton,
    KCelda,
    KInput,
    KMenu,
    KModal,
    KPagination,
    KSelect,
    KTable,
    NavPersonas,
    PersonaFormulario,
  ],
  templateUrl: './personas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Personas {
  private readonly personas = inject(PersonasService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');
  /** Tras una baja o cancelación la fila pierde su menú: el foco va al título al recargar. */
  private enfocarTitulo = false;
  /** Persona con una petición de reenvío en curso (evita dos correos por doble clic). */
  protected readonly reenviando = signal<string | null>(null);

  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly tamanoPagina = TAMANO_PAGINA;
  protected readonly columnas: KTableColumna[] = [
    { clave: 'nombre', titulo: 'Persona', ordenable: true },
    { clave: 'area', titulo: 'Área', ordenable: true, ocultarEnMovil: true },
    { clave: 'rol', titulo: 'Rol', ocultarEnMovil: true },
    { clave: 'estado', titulo: 'Estado' },
    { clave: 'acciones', titulo: 'Acciones', tituloOculto: true, alinear: 'fin' },
  ];

  protected readonly areas = signal<Area[]>([]);
  protected readonly nombreArea = computed(() => {
    const mapa = new Map(this.areas().map((a) => [a.id, a.nombre]));
    return (id: string) => mapa.get(id) ?? '—';
  });
  protected readonly opcionesArea = computed<KSelectOption<string>[]>(() => [
    { label: 'Todas', value: TODOS },
    ...this.areas().map((a) => ({ label: a.nombre, value: a.id })),
  ]);
  protected readonly opcionesRol: KSelectOption<string>[] = [
    { label: 'Todos', value: TODOS },
    { label: ROL_PERSONA.empleado, value: 'empleado' },
    { label: ROL_PERSONA.admin, value: 'admin' },
  ];
  protected readonly opcionesEstado: KSelectOption<string>[] = [
    { label: 'Todos', value: TODOS },
    { label: 'Activas', value: 'activo' },
    { label: 'Invitadas', value: 'invitado' },
    { label: 'De baja', value: 'baja' },
  ];

  protected readonly filtros = inject(NonNullableFormBuilder).group({
    busqueda: [''],
    areaId: [TODOS],
    rol: [TODOS],
    estado: [TODOS],
  });
  protected readonly pagina = signal(1);
  private readonly valoresFiltro = toSignal(
    this.filtros.valueChanges.pipe(
      map(() => this.filtros.getRawValue()),
      debounceTime(250),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      // Cambiar un filtro vuelve a la primera página (en el mismo ciclo: una sola petición).
      tap(() => this.pagina.set(1)),
    ),
    { initialValue: this.filtros.getRawValue() },
  );
  protected readonly orden = signal<KTableOrden>({ clave: 'nombre', direccion: 'asc' });
  private readonly recarga = signal(0);

  protected readonly lista = signal<Lista<PersonaAdmin> | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);

  protected readonly formularioAbierto = signal(false);
  protected readonly editada = signal<PersonaAdmin | null>(null);
  protected readonly confirmacion = signal<{
    accion: 'cancelar' | 'baja';
    persona: PersonaAdmin;
  } | null>(null);
  protected readonly modalAbierto = signal(false);
  protected readonly procesando = signal(false);

  constructor() {
    inject(AreasService)
      .listar()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (a) => this.areas.set(a), error: () => this.areas.set([]) });

    toObservable(
      computed(() => ({
        f: this.valoresFiltro(),
        o: this.orden(),
        pagina: this.pagina(),
        r: this.recarga(),
      })),
    )
      .pipe(
        switchMap(({ f, o, pagina }) => {
          this.cargando.set(true);
          return this.personas
            .listar({
              busqueda: f.busqueda.trim() || undefined,
              areaId: f.areaId === TODOS ? undefined : f.areaId,
              rol: f.rol === TODOS ? undefined : (f.rol as Rol),
              estado: f.estado === TODOS ? undefined : (f.estado as EstadoPersona),
              orden: `${o.direccion === 'desc' ? '-' : ''}${o.clave}`,
              pagina,
              tamanoPagina: TAMANO_PAGINA,
            })
            .pipe(
              map((l): Lista<PersonaAdmin> | null => l),
              catchError(() => of(null)),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((l) => {
        // Si la página quedó vacía (bajas con filtro, última página), se va a la última con datos.
        if (l && !l.items.length && l.total > 0 && this.pagina() > 1) {
          this.pagina.set(Math.ceil(l.total / TAMANO_PAGINA));
          return;
        }
        this.cargando.set(false);
        this.error.set(!l);
        if (l) this.lista.set(l);
        if (this.enfocarTitulo) {
          this.enfocarTitulo = false;
          afterNextRender(() => this.titulo().nativeElement.focus(), { injector: this.injector });
        }
      });
  }

  protected rolDe(p: PersonaAdmin): string {
    return ROL_PERSONA[p.rol];
  }

  protected estadoDe(p: PersonaAdmin) {
    return ESTADO_PERSONA[p.estado];
  }

  protected esYo(p: PersonaAdmin): boolean {
    return p.id === this.auth.persona()?.id;
  }

  protected acciones(p: PersonaAdmin): KMenuItem<Accion>[] {
    if (p.estado === 'invitado') {
      return [
        { valor: 'editar', label: 'Cambiar rol o área', icon: 'edit' },
        { valor: 'reenviar', label: 'Reenviar invitación', icon: 'send' },
        { valor: 'cancelar', label: 'Cancelar invitación', icon: 'x', peligro: true },
      ];
    }
    if (p.estado === 'activo') {
      const editar: KMenuItem<Accion> = {
        valor: 'editar',
        label: 'Cambiar rol o área',
        icon: 'edit',
      };
      // Nadie se da de baja a sí mismo (el servidor también lo impide: 409 AUTO_BAJA).
      return this.esYo(p)
        ? [editar]
        : [editar, { valor: 'baja', label: 'Dar de baja', icon: 'trash', peligro: true }];
    }
    return [];
  }

  protected ordenar(orden: KTableOrden): void {
    this.orden.set(orden);
    this.pagina.set(1);
  }

  protected recargar(): void {
    this.recarga.update((n) => n + 1);
  }

  protected invitar(): void {
    this.editada.set(null);
    this.formularioAbierto.set(true);
  }

  protected alElegir(p: PersonaAdmin, accion: string): void {
    switch (accion as Accion) {
      case 'editar':
        this.editada.set(p);
        this.formularioAbierto.set(true);
        break;
      case 'reenviar':
        if (this.reenviando()) return;
        this.reenviando.set(p.id);
        this.personas.reenviarInvitacion(p.id).subscribe({
          next: () => {
            this.reenviando.set(null);
            this.toast.exito(
              `Enviamos un enlace nuevo a ${p.correo}; el anterior ya no sirve.`,
              'Invitación reenviada',
            );
            this.recargar();
          },
          error: (e: unknown) => {
            this.reenviando.set(null);
            this.avisarError(e);
          },
        });
        break;
      case 'cancelar':
      case 'baja':
        this.confirmacion.set({ accion: accion as 'cancelar' | 'baja', persona: p });
        this.modalAbierto.set(true);
        break;
    }
  }

  protected confirmar(): void {
    const c = this.confirmacion();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    const peticion: Observable<unknown> =
      c.accion === 'baja'
        ? this.personas.darDeBaja(c.persona.id)
        : this.personas.cancelarInvitacion(c.persona.id);
    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.modalAbierto.set(false);
        this.toast.exito(
          c.accion === 'baja'
            ? `${c.persona.nombre} ya no puede entrar. Sus registros se conservan.`
            : `La invitación de ${c.persona.nombre} quedó cancelada.`,
          c.accion === 'baja' ? 'Persona dada de baja' : 'Invitación cancelada',
        );
        this.enfocarTitulo = true;
        this.recargar();
      },
      error: (e: unknown) => {
        this.procesando.set(false);
        this.modalAbierto.set(false);
        this.avisarError(e);
        this.recargar();
      },
    });
  }

  private avisarError(e: unknown): void {
    if (esFallaTransitoria(e)) return;
    this.toast.error(
      apiErrorDe(e)?.mensaje ?? 'No se pudo completar la acción.',
      'No se hizo el cambio',
    );
  }
}
