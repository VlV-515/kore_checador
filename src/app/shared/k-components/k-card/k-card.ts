import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

/**
 * Panel "bordered" (borde 1 px `line`, sin sombra).
 * Slots: contenido por defecto, `[kCardAcciones]` en el encabezado y `[kCardPie]` al final.
 */
@Component({
  selector: 'k-card',
  imports: [KIcon],
  templateUrl: './k-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block rounded-k-lg border border-line bg-surface text-fg',
    '[attr.aria-busy]': 'loading() || null',
  },
})
export class KCard {
  readonly titulo = input<string>('');
  readonly descripcion = input<string>('');
  readonly icon = input<KIconName | undefined>(undefined);
  /** Relleno interno del cuerpo. */
  readonly padding = input<'none' | 'sm' | 'md'>('md');
  readonly loading = input<boolean>(false);
}
