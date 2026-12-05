import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';
import { KToastDatos, KToastTipo, ToastService } from './toast.service';

const ICONOS: Record<KToastTipo, KIconName> = {
  info: 'info',
  exito: 'check-circle',
  aviso: 'alert-triangle',
  error: 'x-circle',
};

const COLORES: Record<KToastTipo, string> = {
  info: 'text-info',
  exito: 'text-success',
  aviso: 'text-warning',
  error: 'text-danger',
};

/** Una notificación (uso interno de `<k-toast>`). */
@Component({
  selector: 'k-toast-item',
  imports: [KIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-k-lg border border-line-strong bg-surface px-4 py-3 text-fg shadow-lg',
    '(mouseenter)': 'servicio.pausar(toast().id)',
    '(mouseleave)': 'servicio.reanudar(toast().id)',
    '(focusin)': 'servicio.pausar(toast().id)',
    '(focusout)': 'servicio.reanudar(toast().id)',
  },
  template: `
    <k-icon [name]="icono()" [size]="20" [class]="color()" class="mt-0.5" />
    <div class="min-w-0 flex-1 text-sm">
      @if (toast().titulo) {
        <p class="font-semibold">{{ toast().titulo }}</p>
      }
      <p [class.text-muted]="toast().titulo">{{ toast().mensaje }}</p>
    </div>
    <button
      type="button"
      class="-m-1 inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
      aria-label="Cerrar notificación"
      (click)="servicio.cerrar(toast().id)"
    >
      <k-icon name="x" [size]="16" />
    </button>
  `,
})
export class KToastItem {
  protected readonly servicio = inject(ToastService);
  readonly toast = input.required<KToastDatos>();
  protected readonly icono = computed(() => ICONOS[this.toast().tipo]);
  protected readonly color = computed(() => COLORES[this.toast().tipo]);
}

/**
 * Contenedor de toasts. Dos regiones vivas siempre presentes: `polite` (info/éxito)
 * y `assertive` (aviso/error), para que los lectores de pantalla anuncien cada mensaje.
 */
@Component({
  selector: 'k-toast',
  imports: [KToastItem],
  templateUrl: './k-toast.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'pointer-events-none fixed inset-x-0 bottom-0 z-[1100] flex flex-col items-center gap-2 p-4 sm:items-end',
  },
})
export class KToast {
  private readonly servicio = inject(ToastService);

  protected readonly tranquilos = computed(() =>
    this.servicio.toasts().filter((t) => t.tipo === 'info' || t.tipo === 'exito'),
  );
  protected readonly urgentes = computed(() =>
    this.servicio.toasts().filter((t) => t.tipo === 'aviso' || t.tipo === 'error'),
  );
}
