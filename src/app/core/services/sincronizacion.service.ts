import { Injectable, signal } from '@angular/core';

/**
 * Aviso de que las checadas pudieron cambiar fuera de la pantalla actual (p. ej. una checada desde el chat). Las
 * pantallas que muestran checadas recargan al cambiar `cambios`. En la Fase 2 lo puede alimentar un canal en vivo.
 */
@Injectable({ providedIn: 'root' })
export class SincronizacionService {
  readonly cambios = signal(0);

  avisar(): void {
    this.cambios.update((n) => n + 1);
  }
}
