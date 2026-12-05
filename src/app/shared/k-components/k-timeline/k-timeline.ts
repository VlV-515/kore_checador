import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';

export type KTimelineTono =
  'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'special' | 'accent';

/** Mismo espíritu que `TimelineItem` del ERP, con tonos del tema en lugar de colores CSS. */
export interface KTimelineItem {
  id: string;
  titulo: string;
  /** Texto a la derecha (hora). */
  fecha: string;
  descripcion?: string;
  icon?: KIconName;
  tono?: KTimelineTono;
  /** Último evento aún "en curso" (punto animado). */
  activo?: boolean;
}

const NODO: Record<KTimelineTono, string> = {
  neutral: 'border-line-strong text-muted',
  info: 'border-info text-info',
  success: 'border-success text-success',
  warning: 'border-warning text-warning',
  danger: 'border-danger text-danger',
  special: 'border-special text-special',
  accent: 'border-accent text-accent-fg',
};

/** Línea de tiempo vertical. Con `seleccionable`, cada evento es un botón que emite `itemClick`. */
@Component({
  selector: 'k-timeline',
  imports: [KIcon, NgTemplateOutlet],
  templateUrl: './k-timeline.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KTimeline {
  readonly items = input<KTimelineItem[]>([]);
  readonly loading = input<boolean>(false);
  readonly vacio = input<string>('Sin eventos.');
  readonly seleccionable = input<boolean>(false);
  /** Etiqueta accesible de la lista. */
  readonly etiqueta = input<string>('Línea de tiempo');
  readonly itemClick = output<KTimelineItem>();

  protected nodo(item: KTimelineItem): string {
    return NODO[item.tono ?? 'neutral'];
  }
}
