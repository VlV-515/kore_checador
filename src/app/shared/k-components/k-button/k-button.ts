import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

export type KButtonColor =
  'primary' | 'secondary' | 'warn' | 'green' | 'orange' | 'purple' | 'gray' | 'transparent';

export type KButtonSize = 'sm' | 'md' | 'lg' | 'xl';

const COLORES: Record<KButtonColor, string> = {
  primary: 'bg-accent text-on-accent border-accent enabled:hover:brightness-110',
  secondary: 'bg-surface-2 text-fg border-line-strong enabled:hover:border-muted',
  warn: 'bg-danger text-on-status border-danger enabled:hover:brightness-110',
  green: 'bg-success text-on-status border-success enabled:hover:brightness-110',
  orange: 'bg-warning text-on-status border-warning enabled:hover:brightness-110',
  purple: 'bg-special text-on-status border-special enabled:hover:brightness-110',
  gray: 'bg-surface text-muted border-line enabled:hover:text-fg enabled:hover:bg-surface-2',
  transparent: 'bg-transparent text-fg border-transparent enabled:hover:bg-surface-2',
};

const TAMANOS: Record<KButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
  xl: 'h-20 px-8 text-xl gap-3 rounded-k-lg',
};

const TAMANOS_ICONO: Record<KButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-20 w-20 rounded-k-lg',
};

/** Botón del design system (API del ERP: `label`, `color`, `disabled`, `icon`, `onClick`). */
@Component({
  selector: 'k-button',
  imports: [KIcon],
  templateUrl: './k-button.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex', '[class.w-full]': 'block()' },
})
export class KButton {
  readonly label = input.required<string>();
  readonly color = input<KButtonColor>('primary');
  readonly disabled = input<boolean>(false);
  readonly icon = input<KIconName | undefined>(undefined);
  readonly loading = input<boolean>(false);
  readonly type = input<'button' | 'submit'>('button');
  readonly size = input<KButtonSize>('md');
  /** Ocupa todo el ancho disponible. */
  readonly block = input<boolean>(false);
  /** Muestra solo el ícono; `label` queda como nombre accesible. */
  readonly soloIcono = input<boolean>(false);
  /**
   * Nombre accesible más específico que el texto visible (p. ej. "Revisar solicitud de Ana" en una tabla).
   * Debe empezar con el texto visible (WCAG 2.5.3).
   */
  readonly etiquetaAccesible = input<string | undefined>(undefined);

  // La API del ERP expone `onClick`; se conserva por compatibilidad.
  // eslint-disable-next-line @angular-eslint/no-output-on-prefix
  readonly onClick = output<void>();

  protected readonly nombreAccesible = computed(
    () => this.etiquetaAccesible() ?? (this.soloIcono() ? this.label() : null),
  );

  protected readonly inactivo = computed(() => this.disabled() || this.loading());

  protected readonly clases = computed(() =>
    [
      'inline-flex w-full items-center justify-center rounded-k border font-medium',
      'transition-[filter,background-color,border-color,color] duration-150 select-none',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-wait aria-disabled:opacity-70',
      COLORES[this.color()],
      this.soloIcono() ? TAMANOS_ICONO[this.size()] : TAMANOS[this.size()],
    ].join(' '),
  );

  protected readonly tamanoIcono = computed(() =>
    this.size() === 'xl' ? 32 : this.size() === 'sm' ? 16 : 18,
  );

  protected alClic(): void {
    if (!this.inactivo()) this.onClick.emit();
  }
}
