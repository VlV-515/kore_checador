import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { esFallaTransitoria } from '../../../core/http/error.interceptor';
import { fechaHoraMx, horaMx } from '../../../core/utils/fechas-mx';
import { KIcon, KMenu, KMenuItem, ToastService } from '../../../shared/k-components';
import { BandejaCorreo } from '../bandeja-correo/bandeja-correo';
import { DemoService } from '../demo.service';
import { SlackChat } from '../slack/slack-chat';
import { USUARIOS_DEMO } from '../usuarios-demo';

type AccionDemo = 'admin' | 'empleado' | 'slack' | 'correo' | 'alterar' | 'reiniciar';

/**
 * Barra flotante del demo (solo con `environment.demo`): simulación de Slack, cambiar de usuario, correo simulado, alterar
 * una checada y reiniciar los datos.
 */
@Component({
  selector: 'app-barra-demo',
  imports: [KIcon, KMenu, BandejaCorreo, SlackChat],
  templateUrl: './barra-demo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraDemo {
  private readonly demo = inject(DemoService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);
  private readonly bandeja = viewChild.required(BandejaCorreo);
  protected readonly auth = inject(AuthService);

  protected readonly alterando = signal(false);
  protected readonly chatAbierto = signal(false);

  protected readonly opciones = computed<KMenuItem<AccionDemo>[]>(() => {
    const persona = this.auth.persona();
    const items: KMenuItem<AccionDemo>[] = [];
    if (!persona || persona.rol !== 'admin')
      items.push({ valor: 'admin', label: 'Entrar como administración', icon: 'shield' });
    if (!persona || persona.correo !== USUARIOS_DEMO[1].correo)
      items.push({ valor: 'empleado', label: 'Entrar como empleada demo', icon: 'user' });
    if (persona) items.push({ valor: 'slack', label: 'Simular Slack (/checar)', icon: 'message' });
    items.push({
      valor: 'correo',
      label: 'Simular correos (invitación y contraseña)',
      icon: 'inbox',
    });
    if (persona) items.push({ valor: 'alterar', label: 'Alterar una checada', icon: 'wand' });
    items.push({ valor: 'reiniciar', label: 'Reiniciar demo', icon: 'refresh', peligro: true });
    return items;
  });

  protected elegir(valor: string): void {
    switch (valor as AccionDemo) {
      case 'admin':
        return this.entrarComo(0);
      case 'empleado':
        return this.entrarComo(1);
      case 'slack':
        return this.chatAbierto.set(true);
      case 'correo':
        return this.bandeja().abrir();
      case 'alterar':
        return this.alterarChecada();
      case 'reiniciar':
        return this.reiniciar();
    }
  }

  /** Cambia de usuario con las cuentas demo (las mismas del aviso "Modo demo" del login). */
  private entrarComo(indice: 0 | 1): void {
    const usuario = USUARIOS_DEMO[indice];
    this.chatAbierto.set(false);
    // login() reemplaza la sesión al responder; si falla, la sesión actual sigue intacta.
    this.auth.login({ correo: usuario.correo, contrasena: usuario.contrasena }).subscribe({
      next: () => {
        void this.router.navigateByUrl(this.auth.rutaInicio());
        this.toast.info(`Ahora usas la cuenta de ${usuario.nombre} (${usuario.rol}).`);
      },
      error: () => this.toast.error('No se pudo cambiar de usuario.'),
    });
  }

  /** Mueve 7 minutos una checada sin recalcular su hash, como si alguien editara la base. */
  private alterarChecada(): void {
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

  /** La base simulada vive en memoria: recargar desde el inicio vuelve a la semilla (la sesión se conserva). */
  private reiniciar(): void {
    this.documento.location.assign(this.documento.baseURI);
  }
}
