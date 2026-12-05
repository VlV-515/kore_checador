import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NgControl, Validators } from '@angular/forms';
import { KIcon } from '../k-icon/k-icon';
import { KIconName } from '../k-icon/k-icons';
import { idUnico, primerError } from '../k-errores';

export type KInputType = 'text' | 'number' | 'email' | 'password' | 'textarea' | 'time' | 'date';

/**
 * Campo de texto con `ControlValueAccessor` (API del ERP: `label`, `placeholder`, `type`,
 * `isReadonly`, `hideError`). Muestra el primer error cuando el control está tocado.
 */
@Component({
  selector: 'k-input',
  imports: [KIcon],
  templateUrl: './k-input.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KInput implements ControlValueAccessor, OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = (() => {
    const ctrl = inject(NgControl, { optional: true, self: true });
    if (ctrl) ctrl.valueAccessor = this;
    return ctrl;
  })();

  readonly label = input<string>('');
  readonly placeholder = input<string>('');
  readonly type = input<KInputType>('text');
  readonly rows = input<number>(3);
  readonly isReadonly = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly hideError = input<boolean>(false);
  readonly hint = input<string>('');
  readonly autocomplete = input<string>('off');
  /** Mínimo/máximo nativo para `date`, `time` y `number` (la validación real va en el formulario). */
  readonly min = input<string>('');
  readonly max = input<string>('');
  readonly icon = input<KIconName | undefined>(undefined);

  readonly valueChange = output<string | number>();
  readonly changed = output<string | number>();
  readonly enterPressed = output<string | number>();
  readonly blurred = output<string | number>();
  readonly focused = output<FocusEvent>();

  protected readonly id = idUnico('k-input');
  protected readonly idError = `${this.id}-error`;
  protected readonly idHint = `${this.id}-hint`;

  protected readonly valor = signal<string | number>('');
  protected readonly verContrasena = signal(false);
  private readonly deshabilitadoPorForm = signal(false);
  /** Se incrementa con cada evento del control para recalcular el error. */
  private readonly versionControl = signal(0);

  protected readonly inactivo = computed(() => this.deshabilitadoPorForm() || this.disabled());
  protected readonly tipoEfectivo = computed(() =>
    this.type() === 'password' && this.verContrasena() ? 'text' : this.type(),
  );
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

  private onChange: (valor: string | number) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  ngOnInit(): void {
    // markAllAsTouched() desde el formulario no pasa por este componente: escuchamos los eventos
    // del control (Angular 18+) para refrescar el mensaje de error (mismo patrón que el ERP).
    this.ngControl?.control?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.versionControl.update((v) => v + 1));
  }

  protected alEscribir(evento: Event): void {
    const crudo = (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
    let valor: string | number = crudo;
    if (this.type() === 'number' && crudo !== '') {
      const numero = Number(crudo);
      if (!Number.isNaN(numero)) valor = numero;
    }
    this.valor.set(valor);
    this.onChange(valor);
    this.valueChange.emit(valor);
  }

  protected alCambiar(evento: Event): void {
    this.changed.emit((evento.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  protected alSalir(): void {
    this.onTouched();
    this.versionControl.update((v) => v + 1);
    this.blurred.emit(this.valor());
  }

  protected alEnfocar(evento: FocusEvent): void {
    this.focused.emit(evento);
  }

  protected alEnter(): void {
    this.enterPressed.emit(this.valor());
  }

  protected alternarContrasena(): void {
    this.verContrasena.update((v) => !v);
  }

  writeValue(valor: string | number | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(fn: (valor: string | number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitadoPorForm.set(deshabilitado);
  }
}
