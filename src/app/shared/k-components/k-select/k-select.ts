import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NgControl, Validators } from '@angular/forms';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Listbox, Option } from '@angular/aria/listbox';
import { KIcon } from '../k-icon/k-icon';
import { idUnico, primerError } from '../k-errores';

export interface KSelectOption<V = unknown> {
  label: string;
  value: V;
  disabled?: boolean;
}

type ValorSelect = unknown;

const POSICIONES: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/**
 * Select con `ControlValueAccessor` (API del ERP: `label`, `placeholder`, `options`, `multiple`).
 * Base headless: `ngListbox` de Angular Aria dentro de un overlay conectado del CDK.
 */
@Component({
  selector: 'k-select',
  imports: [KIcon, CdkConnectedOverlay, CdkOverlayOrigin, Listbox, Option],
  templateUrl: './k-select.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KSelect implements ControlValueAccessor, OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = (() => {
    const ctrl = inject(NgControl, { optional: true, self: true });
    if (ctrl) ctrl.valueAccessor = this;
    return ctrl;
  })();

  readonly label = input<string>('');
  readonly placeholder = input<string>('Selecciona una opción');
  readonly disabled = input<boolean>(false);
  readonly multiple = input<boolean>(false);
  readonly options = input<KSelectOption[]>([]);
  readonly hideError = input<boolean>(false);
  readonly hint = input<string>('');

  readonly selectionChange = output<ValorSelect>();
  readonly opened = output<void>();
  readonly closed = output<void>();
  readonly blurred = output<ValorSelect>();

  protected readonly id = idUnico('k-select');
  protected readonly idLabel = `${this.id}-label`;
  protected readonly idLista = `${this.id}-lista`;
  protected readonly idError = `${this.id}-error`;
  protected readonly idHint = `${this.id}-hint`;
  protected readonly posiciones = POSICIONES;

  private readonly disparador = viewChild.required<ElementRef<HTMLButtonElement>>('disparador');
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');

  protected readonly abierto = signal(false);
  protected readonly ancho = signal(0);
  protected readonly valores = signal<ValorSelect[]>([]);
  private readonly deshabilitadoPorForm = signal(false);
  private readonly versionControl = signal(0);

  protected readonly inactivo = computed(() => this.deshabilitadoPorForm() || this.disabled());
  protected readonly texto = computed(() => {
    const elegidos = this.options().filter((o) => this.valores().includes(o.value));
    return elegidos.map((o) => o.label).join(', ');
  });
  protected readonly mensajeError = computed(() => {
    this.versionControl();
    const ctrl = this.ngControl?.control;
    if (!ctrl || !ctrl.invalid || !ctrl.touched) return null;
    return primerError(ctrl.errors);
  });
  protected readonly requerido = computed(() => {
    this.versionControl();
    return !!this.ngControl?.control?.hasValidator(Validators.required);
  });
  protected readonly describedBy = computed(() => {
    if (this.mensajeError() && !this.hideError()) return this.idError;
    return this.hint() ? this.idHint : null;
  });

  private onChange: (valor: ValorSelect) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  ngOnInit(): void {
    this.ngControl?.control?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.versionControl.update((v) => v + 1));
  }

  protected alternar(): void {
    if (this.abierto()) this.cerrar();
    else this.abrir();
  }

  protected abrir(): void {
    if (this.inactivo() || this.abierto()) return;
    this.ancho.set(this.disparador().nativeElement.getBoundingClientRect().width);
    this.abierto.set(true);
    this.opened.emit();
  }

  protected cerrar(devolverFoco = true): void {
    if (!this.abierto()) return;
    this.abierto.set(false);
    this.closed.emit();
    this.marcarTocado();
    if (devolverFoco) this.disparador().nativeElement.focus();
  }

  protected alAdjuntar(): void {
    // El overlay ya está en el DOM: el foco pasa a la lista (activedescendant).
    queueMicrotask(() => this.lista()?.nativeElement.focus());
  }

  protected alTeclaDisparador(evento: KeyboardEvent): void {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(evento.key)) {
      evento.preventDefault();
      this.abrir();
    }
  }

  protected alTeclaOverlay(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      this.cerrar();
    } else if (evento.key === 'Tab') {
      // Devolver el foco al disparador antes del Tab nativo: el navegador avanza al siguiente campo.
      this.cerrar();
    }
  }

  protected alSeleccionar(valores: ValorSelect[]): void {
    if (!this.multiple() && valores.length === 0) {
      // Selección explícita de Aria: elegir de nuevo la opción actual la des-selecciona; la conservamos.
      this.cerrar();
      return;
    }
    const nuevos = this.multiple() ? valores : valores.slice(-1);
    this.valores.set(nuevos);
    const valor = this.multiple() ? nuevos : (nuevos[0] ?? null);
    this.onChange(valor);
    this.selectionChange.emit(valor);
    if (!this.multiple()) this.cerrar();
  }

  protected alSalir(): void {
    if (!this.abierto()) this.marcarTocado();
  }

  private marcarTocado(): void {
    this.onTouched();
    this.versionControl.update((v) => v + 1);
    this.blurred.emit(this.multiple() ? this.valores() : (this.valores()[0] ?? null));
  }

  writeValue(valor: ValorSelect): void {
    if (Array.isArray(valor)) this.valores.set([...valor]);
    else this.valores.set(valor === null || valor === undefined || valor === '' ? [] : [valor]);
  }

  registerOnChange(fn: (valor: ValorSelect) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitadoPorForm.set(deshabilitado);
  }
}
