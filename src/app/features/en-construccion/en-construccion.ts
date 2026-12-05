import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { KCard, KIcon } from '../../shared/k-components';

/** Pantalla temporal de una sección que llega en una entrega posterior. */
@Component({
  selector: 'app-en-construccion',
  imports: [KCard, KIcon],
  templateUrl: './en-construccion.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnConstruccion {
  /** Vienen de `data` de la ruta (withComponentInputBinding). */
  readonly titulo = input<string>('Sección');
  readonly entrega = input<number>(0);
}
