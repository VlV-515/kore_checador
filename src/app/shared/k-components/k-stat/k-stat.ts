import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

export type KStatTono = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'special';

const TONO_ICONO: Record<KStatTono, string> = {
  neutral: 'bg-surface-2 text-muted',
  info: 'bg-info/10 text-info',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  special: 'bg-special/10 text-special',
};

/** Indicador numérico: etiqueta, valor grande y detalle opcional. */
@Component({
  selector: 'k-stat',
  imports: [KIcon],
  template: `
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-medium tracking-wide text-muted uppercase">{{ label() }}</p>
        @if (loading()) {
          <p class="mt-2 h-7 w-20 animate-pulse rounded bg-surface-2" aria-hidden="true"></p>
          <span class="sr-only">Cargando</span>
        } @else {
          <p class="mt-1 text-2xl font-semibold text-fg tabular-nums">{{ valor() }}</p>
        }
        @if (detalle()) {
          <p class="mt-1 text-xs text-muted">{{ detalle() }}</p>
        }
      </div>
      @if (icon(); as nombre) {
        <span class="rounded-k p-2" [class]="claseIcono()"
          ><k-icon [name]="nombre" [size]="20"
        /></span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-k border border-line bg-surface p-4' },
})
export class KStat {
  readonly label = input.required<string>();
  readonly valor = input<string | number>('');
  readonly detalle = input<string>('');
  readonly icon = input<KIconName | null>(null);
  readonly tono = input<KStatTono>('neutral');
  readonly loading = input<boolean>(false);

  protected readonly claseIcono = computed(() => TONO_ICONO[this.tono()]);
}
