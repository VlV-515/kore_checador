import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CorreoSimulado } from '../../../core/models';
import { fechaHoraMx } from '../../../core/utils/fechas-mx';
import { KButton, KDrawer, KIcon } from '../../../shared/k-components';
import { DemoService } from '../demo.service';

/** Bandeja de correo simulada del demo (invitaciones y recuperación); se abre desde la barra de demo. */
@Component({
  selector: 'app-bandeja-correo',
  imports: [KButton, KDrawer, KIcon],
  templateUrl: './bandeja-correo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BandejaCorreo {
  private readonly demo = inject(DemoService);
  private readonly router = inject(Router);

  protected readonly abierta = signal(false);
  protected readonly cargando = signal(false);
  protected readonly error = signal(false);
  protected readonly correos = signal<CorreoSimulado[]>([]);
  protected readonly fechaHoraMx = fechaHoraMx;

  abrir(): void {
    this.abierta.set(true);
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.demo.correos().subscribe({
      next: (lista) => {
        this.correos.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  protected abrirEnlace(correo: CorreoSimulado): void {
    this.abierta.set(false);
    void this.router.navigateByUrl(correo.enlace);
  }
}
