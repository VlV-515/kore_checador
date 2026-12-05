import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { EstadoSolicitud, Solicitud } from '../../../core/models';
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
  protected readonly items = signal<Solicitud[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly modalNueva = signal(false);
  protected readonly vacio = computed(() =>
    this.filtro() === 'todas'
      ? 'Aún no has enviado solicitudes de corrección.'
      : `No tienes solicitudes ${this.opciones.find((o) => o.value === this.filtro())?.label.toLowerCase()}.`,
  );

  constructor() {
    this.cargar();
  }

  protected cambiarFiltro(valor: unknown): void {
    this.filtro.set((valor as FiltroEstado | null) ?? 'todas');
    this.cargar();
  }

  protected cargar(): void {
    const filtro = this.filtro();
    this.cargando.set(true);
    this.error.set(false);
    this.solicitudes
      .listar({ estado: filtro === 'todas' ? undefined : filtro, tamanoPagina: 100 })
      .subscribe({
        next: (r) => {
          if (filtro !== this.filtro()) return;
          this.items.set(r.items);
          this.cargando.set(false);
        },
        error: () => {
          this.error.set(true);
          this.cargando.set(false);
        },
      });
  }
}
