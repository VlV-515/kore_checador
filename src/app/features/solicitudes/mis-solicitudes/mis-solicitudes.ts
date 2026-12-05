import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { catchError, map, of, switchMap } from 'rxjs';
import { EstadoSolicitud, Lista, Solicitud } from '../../../core/models';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { fechaHoraMx } from '../../../core/utils/fechas-mx';
import {
  KBadge,
  KButton,
  KCard,
  KIcon,
  KSelect,
  KSelectOption,
} from '../../../shared/k-components';
import { ESTADO_SOLICITUD, TIPO_CHECADA } from '../../../shared/presentacion/checadas';
import { NuevaSolicitud } from '../nueva-solicitud/nueva-solicitud';

type FiltroEstado = EstadoSolicitud | 'todas';

const TAMANO_PAGINA = 20;

/** Mis solicitudes de corrección con su estado y la respuesta del administrador. */
@Component({
  selector: 'app-mis-solicitudes',
  imports: [ReactiveFormsModule, KBadge, KButton, KCard, KIcon, KSelect, NuevaSolicitud],
  templateUrl: './mis-solicitudes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisSolicitudes {
  private readonly solicitudes = inject(SolicitudesService);

  protected readonly tipos = TIPO_CHECADA;
  protected readonly estados = ESTADO_SOLICITUD;
  protected readonly fechaHoraMx = fechaHoraMx;
  protected readonly opciones: KSelectOption<FiltroEstado>[] = [
    { label: 'Todas', value: 'todas' },
    { label: 'Pendientes', value: 'pendiente' },
    { label: 'Aprobadas', value: 'aprobada' },
    { label: 'Rechazadas', value: 'rechazada' },
  ];

  protected readonly control = new FormControl<FiltroEstado>('todas', { nonNullable: true });
  protected readonly filtro = signal<FiltroEstado>('todas');
  private readonly pagina = signal(1);
  private readonly recarga = signal(0);
  protected readonly items = signal<Solicitud[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly modalNueva = signal(false);
  protected readonly hayMas = computed(() => this.items().length < this.total());
  protected readonly vacio = computed(() =>
    this.filtro() === 'todas'
      ? 'Aún no has enviado solicitudes de corrección.'
      : `No tienes solicitudes ${this.opciones.find((o) => o.value === this.filtro())?.label.toLowerCase()}.`,
  );

  constructor() {
    // switchMap cancela la consulta anterior al cambiar de filtro: no llegan respuestas ni errores tardíos.
    toObservable(
      computed(() => ({ filtro: this.filtro(), pagina: this.pagina(), recarga: this.recarga() })),
    )
      .pipe(
        switchMap(({ filtro, pagina }) => {
          this.cargando.set(true);
          this.error.set(false);
          return this.solicitudes
            .listar({
              estado: filtro === 'todas' ? undefined : filtro,
              pagina,
              tamanoPagina: TAMANO_PAGINA,
            })
            .pipe(
              map((lista): Lista<Solicitud> | null => lista),
              catchError(() => of(null)),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        if (lista) {
          this.items.update((previas) =>
            lista.pagina === 1 ? lista.items : [...previas, ...lista.items],
          );
          this.total.set(lista.total);
        } else this.error.set(true);
        this.cargando.set(false);
      });
  }

  protected cambiarFiltro(valor: unknown): void {
    this.filtro.set((valor as FiltroEstado | null) ?? 'todas');
    this.pagina.set(1);
  }

  protected verMas(): void {
    this.pagina.update((p) => p + 1);
  }

  protected cargar(): void {
    this.pagina.set(1);
    this.recarga.update((n) => n + 1);
  }
}
