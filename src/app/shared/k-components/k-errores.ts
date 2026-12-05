import { ValidationErrors } from '@angular/forms';

type Mensaje = (detalle: unknown) => string;

function campo(detalle: unknown, llave: string): unknown {
  return typeof detalle === 'object' && detalle !== null
    ? (detalle as Record<string, unknown>)[llave]
    : undefined;
}

/** Mensajes de error compartidos por los k-components de captura (mismos textos que el ERP). */
export const K_ERRORES: Record<string, Mensaje> = {
  required: () => 'Este campo es requerido',
  requiredTrue: () => 'Debes aceptar para continuar',
  email: () => 'Ingresa un email válido',
  min: (e) => `El valor mínimo es ${campo(e, 'min')}`,
  max: (e) => `El valor máximo es ${campo(e, 'max')}`,
  minlength: (e) => `Mínimo ${campo(e, 'requiredLength')} caracteres`,
  maxlength: (e) => `Máximo ${campo(e, 'requiredLength')} caracteres`,
  pattern: () => 'Formato inválido',
  entero: () => 'Usa un número entero',
  noCoinciden: () => 'Las contraseñas no coinciden',
  /** Error devuelto por la API para el campo (`detalles` de ApiError). */
  futura: () => 'No puede ser una fecha u hora futura',
  servidor: (e) => (typeof e === 'string' ? e : 'Valor inválido'),
};

/** Primer mensaje de error legible de un control. */
export function primerError(errores: ValidationErrors | null | undefined): string | null {
  if (!errores) return null;
  const llave = Object.keys(errores)[0];
  if (!llave) return null;
  const mensaje = K_ERRORES[llave];
  return mensaje ? mensaje(errores[llave]) : 'Valor inválido';
}

let contador = 0;
/** Id único para asociar `label`, ayuda y error. */
export function idUnico(prefijo: string): string {
  contador += 1;
  return `${prefijo}-${contador}`;
}
