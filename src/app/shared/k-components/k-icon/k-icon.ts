import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { K_ICONS, KIconName } from './k-icons';

/**
 * Ícono SVG inline que toma el color del texto (`currentColor`).
 * Decorativo por defecto (`aria-hidden`); con `etiqueta` se anuncia como imagen.
 */
@Component({
  selector: 'k-icon',
  templateUrl: './k-icon.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0 items-center justify-center' },
})
export class KIcon {
  readonly name = input.required<KIconName>();
  readonly size = input<number>(20);
  readonly etiqueta = input<string | undefined>(undefined);

  protected readonly paths = computed<readonly string[]>(() => K_ICONS[this.name()] ?? []);
}
