import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { esFallaTransitoria } from '../../../core/http/error.interceptor';
import { fechaHoraMx, horaMx } from '../../../core/utils/fechas-mx';
import { KButton, ToastService } from '../../../shared/k-components';
import { BandejaCorreo } from '../bandeja-correo/bandeja-correo';
import { DemoService } from '../demo.service';

/** Barra flotante del demo (solo con `environment.demo`): correo simulado y alterar una checada. */
@Component({
  selector: 'app-barra-demo',
  imports: [KButton, BandejaCorreo],
  templateUrl: './barra-demo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraDemo {
  private readonly demo = inject(DemoService);
  private readonly toast = inject(ToastService);
  private readonly bandeja = viewChild.required(BandejaCorreo);
  protected readonly auth = inject(AuthService);

  protected readonly alterando = signal(false);

  protected abrirCorreo(): void {
    this.bandeja().abrir();
  }

  /** Mueve 7 minutos una checada sin recalcular su hash, como si alguien editara la base. */
  protected alterarChecada(): void {
    if (this.alterando()) return;
    this.alterando.set(true);
    this.demo.alterarChecada().subscribe({
      next: (a) => {
        this.alterando.set(false);
        this.toast.info(
          `${a.nombre}: ${fechaHoraMx(a.tsAntes)} → ${horaMx(a.tsDespues)}, sin recalcular su hash ni dejar rastro. Ve a Bitácora y verifica la integridad.`,
          'Checada alterada en la base',
        );
      },
      error: (e: unknown) => {
        this.alterando.set(false);
        if (!esFallaTransitoria(e)) this.toast.error('No se pudo alterar la checada.');
      },
    });
  }
}
