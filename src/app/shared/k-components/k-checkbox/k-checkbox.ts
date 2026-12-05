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
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { K_ERRORES, idUnico, primerError } from '../k-errores';

/**
 * Casilla con `ControlValueAccessor`. El texto se proyecta (admite enlaces).
 * Usa el checkbox nativo (accesible por defecto) con el acento del tema.
 */
@Component({
  selector: 'k-checkbox',
  templateUrl: './k-checkbox.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class KCheckbox implements ControlValueAccessor, OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = (() => {
    const ctrl = inject(NgControl, { optional: true, self: true });
    if (ctrl) ctrl.valueAccessor = this;
    return ctrl;
  })();

  readonly disabled = input<boolean>(false);
  readonly hideError = input<boolean>(false);
  readonly changed = output<boolean>();

  protected readonly id = idUnico('k-checkbox');
  protected readonly idError = `${this.id}-error`;
  protected readonly marcado = signal(false);
  private readonly deshabilitadoPorForm = signal(false);
  private readonly versionControl = signal(0);

  protected readonly inactivo = computed(() => this.deshabilitadoPorForm() || this.disabled());
  protected readonly mensajeError = computed(() => {
    this.versionControl();
    const ctrl = this.ngControl?.control;
    if (!ctrl || !ctrl.invalid || !ctrl.touched) return null;
    // En una casilla, `required` (de requiredTrue) significa "debes marcarla".
    return ctrl.errors?.['required'] ? K_ERRORES['requiredTrue'](true) : primerError(ctrl.errors);
  });

  private onChange: (valor: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  ngOnInit(): void {
    this.ngControl?.control?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.versionControl.update((v) => v + 1));
  }

  protected alCambiar(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).checked;
    this.marcado.set(valor);
    this.onChange(valor);
    this.onTouched();
    this.changed.emit(valor);
  }

  protected alSalir(): void {
    this.onTouched();
    this.versionControl.update((v) => v + 1);
  }

  writeValue(valor: boolean | null): void {
    this.marcado.set(!!valor);
  }

  registerOnChange(fn: (valor: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitadoPorForm.set(deshabilitado);
  }
}
