import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

export type KBadgeTono =
  'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'special' | 'accent';

const TONOS: Record<KBadgeTono, string> = {
  neutral: 'border-line-strong bg-surface-2 text-muted',
  info: 'border-info/40 bg-info/10 text-info',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-danger/40 bg-danger/10 text-danger',
  special: 'border-special/40 bg-special/10 text-special',
  accent: 'border-accent/40 bg-accent/10 text-accent-fg',
};

/** Etiqueta corta de estado. El color nunca va solo: siempre acompaña un texto (y opcionalmente un ícono o punto). */
@Component({
  selector: 'k-badge',
  imports: [KIcon],
  template: `
    @if (icon(); as nombre) {
      <k-icon [name]="nombre" [size]="12" />
    } @else if (punto()) {
      <span class="h-1.5 w-1.5 rounded-full bg-current" [class.animate-pulse]="pulso()"></span>
    }
    {{ label() }}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'clases()' },
})
export class KBadge {
  readonly label = input.required<string>();
  readonly tono = input<KBadgeTono>('neutral');
  readonly icon = input<KIconName | null>(null);
  /** Punto de color antes del texto. */
  readonly punto = input<boolean>(false);
  /** Punto animado (estado "en vivo"); respeta `prefers-reduced-motion`. */
  readonly pulso = input<boolean>(false);

  protected readonly clases = computed(
    () =>
      `inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap motion-reduce:[&_*]:animate-none ${TONOS[this.tono()]}`,
  );
}
