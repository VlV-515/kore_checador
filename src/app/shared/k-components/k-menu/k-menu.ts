import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

export interface KMenuItem<V extends string = string> {
  valor: V;
  label: string;
  icon?: KIconName;
  /** Pinta la opción como destructiva (texto `danger`). */
  peligro?: boolean;
}

/**
 * Menú de acciones sobre Angular Aria (`ngMenuTrigger` + `ngMenu`): flechas, Enter, Esc y typeahead.
 * El contenido del disparador se proyecta (`ng-content`).
 */
@Component({
  selector: 'k-menu',
  imports: [Menu, MenuContent, MenuItem, MenuTrigger, KIcon],
  templateUrl: './k-menu.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative inline-block' },
})
export class KMenu {
  /** Nombre accesible del disparador. */
  readonly label = input.required<string>();
  readonly items = input.required<KMenuItem[]>();
  readonly alinear = input<'inicio' | 'fin'>('fin');
  readonly seleccion = output<string>();
}
