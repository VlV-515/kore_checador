import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { KIcon } from '../k-icon/k-icon';

export interface KTableColumna {
  /** Llave de la fila que muestra la celda por defecto y que identifica la plantilla `kCelda`. */
  clave: string;
  titulo: string;
  alinear?: 'inicio' | 'fin';
  ordenable?: boolean;
  /** Oculta la columna en pantallas angostas (< 640 px). */
  ocultarEnMovil?: boolean;
  /** Título solo para lectores de pantalla (p. ej. columna de acciones). */
  tituloOculto?: boolean;
}

export type KTableDireccion = 'asc' | 'desc';
export interface KTableOrden {
  clave: string;
  direccion: KTableDireccion;
}

/** Contexto de las plantillas de celda: `let-fila` y `let-i="indice"`. */
export interface KTableCeldaContexto<T> {
  $implicit: T;
  indice: number;
}

/** Plantilla para una columna: `<ng-template kCelda="nombre" let-fila>…</ng-template>`. */
@Directive({ selector: 'ng-template[kCelda]' })
export class KCelda {
  readonly kCelda = input.required<string>();
  readonly plantilla = inject<TemplateRef<KTableCeldaContexto<unknown>>>(TemplateRef);
}

/**
 * Tabla accesible con columnas declarativas, plantillas por celda, orden por columna (`aria-sort`), estados de
 * carga y vacío, y desplazamiento horizontal en pantallas angostas.
 */
@Component({
  selector: 'k-table',
  imports: [NgTemplateOutlet, KIcon],
  templateUrl: './k-table.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KTable<T extends object> {
  readonly columnas = input.required<KTableColumna[]>();
  readonly filas = input<T[]>([]);
  /** Nombre accesible de la tabla. */
  readonly etiqueta = input.required<string>();
  readonly loading = input<boolean>(false);
  readonly vacio = input<string>('Sin registros');
  /** Llave única de la fila para el `track`. */
  readonly llave = input<keyof T & string>('id' as keyof T & string);
  readonly orden = input<KTableOrden | null>(null);
  readonly ordenChange = output<KTableOrden>();

  private readonly celdas = contentChildren(KCelda);
  protected readonly plantillas = computed(
    () => new Map(this.celdas().map((c) => [c.kCelda(), c.plantilla])),
  );
  protected readonly filasSkeleton = [1, 2, 3, 4, 5];

  protected valor(fila: T, clave: string): unknown {
    return (fila as Record<string, unknown>)[clave];
  }

  protected idDe(fila: T, indice: number): unknown {
    return (fila as Record<string, unknown>)[this.llave()] ?? indice;
  }

  protected ariaSort(col: KTableColumna): 'ascending' | 'descending' | 'none' | null {
    if (!col.ordenable) return null;
    const o = this.orden();
    if (!o || o.clave !== col.clave) return 'none';
    return o.direccion === 'asc' ? 'ascending' : 'descending';
  }

  protected ordenar(col: KTableColumna): void {
    const o = this.orden();
    const direccion: KTableDireccion =
      o?.clave === col.clave && o.direccion === 'asc' ? 'desc' : 'asc';
    this.ordenChange.emit({ clave: col.clave, direccion });
  }
}
