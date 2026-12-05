import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type KProgressTono = 'info' | 'success' | 'warning' | 'danger' | 'accent';

const TONOS: Record<KProgressTono, string> = {
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  accent: 'bg-accent',
};

/** Barra de progreso accesible (`role="progressbar"`). El valor puede pasar de `max`: la barra se topa al 100 %. */
@Component({
  selector: 'k-progress',
  template: `
    <div
      class="h-2 w-full overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      [attr.aria-label]="etiqueta()"
      [attr.aria-valuenow]="valorAria()"
      aria-valuemin="0"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuetext]="textoValor() || null"
    >
      <div
        class="h-full rounded-full transition-[width] motion-reduce:transition-none"
        [class]="clase()"
        [style.width.%]="porcentaje()"
      ></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KProgress {
  readonly valor = input.required<number>();
  readonly max = input<number>(100);
  readonly etiqueta = input.required<string>();
  /** Texto para lectores de pantalla (p. ej. "44 h de 46 h"). */
  readonly textoValor = input<string>('');
  readonly tono = input<KProgressTono>('info');

  protected readonly porcentaje = computed(() =>
    this.max() > 0 ? Math.min(100, Math.max(0, (this.valor() / this.max()) * 100)) : 0,
  );
  /** ARIA exige `valuenow` ≤ `valuemax`: el valor real va en `aria-valuetext`. */
  protected readonly valorAria = computed(() => Math.min(Math.max(0, this.valor()), this.max()));
  protected readonly clase = computed(() => TONOS[this.tono()]);
}
