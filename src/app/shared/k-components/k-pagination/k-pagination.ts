import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { KButton } from '../k-button/k-button';

/** Paginación de listas `{ pagina, tamanoPagina, total }` con "anterior" y "siguiente". */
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
          [disabled]="pagina() <= 1 || disabled()"
          (onClick)="ir(pagina() - 1)"
        />
        <span class="text-sm text-muted tabular-nums"
          >Página {{ pagina() }} de {{ paginas() }}</span
        >
        <k-button
          label="Siguiente"
          color="secondary"
          size="sm"
          icon="chevron-right"
          [disabled]="pagina() >= paginas() || disabled()"
          (onClick)="ir(pagina() + 1)"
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
  protected readonly desde = computed(() =>
    this.total() ? (this.pagina() - 1) * this.tamanoPagina() + 1 : 0,
  );
  protected readonly hasta = computed(() =>
    Math.min(this.total(), this.pagina() * this.tamanoPagina()),
  );

  protected ir(pagina: number): void {
    this.paginaChange.emit(Math.min(Math.max(1, pagina), this.paginas()));
  }
}
