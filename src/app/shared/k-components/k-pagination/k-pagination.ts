import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { KButton } from '../k-button/k-button';

/**
 * Paginación de listas `{ pagina, tamanoPagina, total }` con "anterior" y "siguiente". Mientras carga (`disabled`) los
 * botones ignoran el clic sin perder el foco; si el botón enfocado queda deshabilitado (primera o última página), el
 * foco pasa al otro.
 */
@Component({
  selector: 'k-pagination',
  imports: [KButton],
  template: `
    <nav class="flex flex-wrap items-center justify-between gap-3" [attr.aria-label]="etiqueta()">
      <p class="text-sm text-muted" aria-live="polite">
        @if (total()) {
          {{ desde() }}–{{ hasta() }} de {{ total() }}
        } @else {
          Sin resultados
        }
      </p>
      <div class="flex items-center gap-2">
        <k-button
          label="Anterior"
          color="secondary"
          size="sm"
          icon="chevron-left"
          [disabled]="actual() <= 1"
          (onClick)="ir(actual() - 1)"
        />
        <span class="text-sm text-muted tabular-nums" tabindex="-1"
          >Página {{ actual() }} de {{ paginas() }}</span
        >
        <k-button
          label="Siguiente"
          color="secondary"
          size="sm"
          icon="chevron-right"
          [disabled]="actual() >= paginas()"
          (onClick)="ir(actual() + 1)"
        />
      </div>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KPagination {
  readonly pagina = input.required<number>();
  readonly tamanoPagina = input.required<number>();
  readonly total = input.required<number>();
  readonly disabled = input<boolean>(false);
  readonly etiqueta = input<string>('Paginación');
  readonly paginaChange = output<number>();

  protected readonly paginas = computed(() =>
    Math.max(1, Math.ceil(this.total() / Math.max(1, this.tamanoPagina()))),
  );
  /** Página acotada al rango válido (la lista pudo encogerse). */
  protected readonly actual = computed(() => Math.min(Math.max(1, this.pagina()), this.paginas()));
  protected readonly desde = computed(() =>
    this.total() ? (this.actual() - 1) * this.tamanoPagina() + 1 : 0,
  );
  protected readonly hasta = computed(() =>
    Math.min(this.total(), this.actual() * this.tamanoPagina()),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private teniaFoco = false;

  constructor() {
    afterRenderEffect(() => {
      this.pagina();
      this.paginas();
      if (!this.teniaFoco) return;
      this.teniaFoco = false;
      const activo = document.activeElement;
      if (activo && this.host.contains(activo) && !(activo as HTMLButtonElement).disabled) return;
      const destino =
        this.host.querySelector<HTMLElement>('button:not([disabled])') ??
        this.host.querySelector<HTMLElement>('span[tabindex]');
      destino?.focus();
    });
  }

  protected ir(pagina: number): void {
    if (this.disabled()) return;
    const destino = Math.min(Math.max(1, pagina), this.paginas());
    if (destino === this.actual()) return;
    this.teniaFoco = this.host.contains(document.activeElement);
    this.paginaChange.emit(destino);
  }
}
