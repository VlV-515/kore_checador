import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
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
 * El contenido del disparador se proyecta (`ng-content`). El panel se muestra en la capa superior (popover) y se
 * coloca junto al disparador; se recoloca al hacer scroll o cambiar el tamaño de la ventana.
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

  private readonly menu = viewChild.required(Menu);
  private readonly disparador = viewChild.required<ElementRef<HTMLElement>>('disparador');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  constructor() {
    const recolocar = () => this.colocar();
    const destroyRef = inject(DestroyRef);
    let escuchando = false;
    // Las opciones se pintan después de abrir: al cambiar el alto del panel se vuelve a colocar (p. ej. para abrir
    // hacia arriba cerca del borde inferior).
    let observador: ResizeObserver | null = null;
    const dejarDeEscuchar = () => {
      if (!escuchando) return;
      window.removeEventListener('scroll', recolocar, true);
      window.removeEventListener('resize', recolocar);
      observador?.disconnect();
      observador = null;
      escuchando = false;
    };
    destroyRef.onDestroy(dejarDeEscuchar);

    afterRenderEffect(() => {
      const visible = this.menu().visible();
      const panel = this.panel().nativeElement;
      const conPopover = typeof panel.showPopover === 'function';
      if (visible) {
        if (conPopover && !panel.matches(':popover-open')) panel.showPopover();
        this.colocar();
        if (!escuchando) {
          window.addEventListener('scroll', recolocar, true);
          window.addEventListener('resize', recolocar);
          if (typeof ResizeObserver === 'function') {
            observador = new ResizeObserver(recolocar);
            observador.observe(panel);
          }
          escuchando = true;
        }
      } else {
        if (conPopover && panel.matches(':popover-open')) panel.hidePopover();
        dejarDeEscuchar();
      }
    });
  }

  /** Coloca el panel bajo el disparador (o encima, si no cabe), dentro de la ventana. */
  private colocar(): void {
    const panel = this.panel().nativeElement;
    const ancla = this.disparador().nativeElement.getBoundingClientRect();
    const { offsetWidth: ancho, offsetHeight: alto } = panel;
    const margen = 8;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    let left = this.alinear() === 'fin' ? ancla.right - ancho : ancla.left;
    left = Math.min(Math.max(margen, left), Math.max(margen, vw - ancho - margen));
    let top = ancla.bottom + margen;
    if (top + alto > vh - margen && ancla.top - alto - margen >= margen)
      top = ancla.top - alto - margen;
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }
}
