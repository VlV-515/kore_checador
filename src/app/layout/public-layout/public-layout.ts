import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { KLogo } from '../../shared/k-components/k-logo/k-logo';
import { TemaToggle } from '../tema-toggle/tema-toggle';

/** Layout de las páginas públicas (login, activación, legal, galería). */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, KLogo, TemaToggle],
  templateUrl: './public-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-dvh flex-col' },
})
export class PublicLayout {
  /** El `<base href>` haría que `#contenido` navegue a la raíz: movemos el foco a mano. */
  protected saltarAlContenido(evento: Event): void {
    evento.preventDefault();
    document.getElementById('contenido')?.focus();
  }
}
