import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Mínimo de caracteres de contraseña (mismo valor que valida el servidor). */
export const MIN_CONTRASENA = 10;

/** Validador de grupo: `confirmar` debe ser igual a `contrasena`; marca el error en `confirmar`. */
export const contrasenasCoinciden: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const contrasena = grupo.get('contrasena');
  const confirmar = grupo.get('confirmar');
  if (!contrasena || !confirmar) return null;
  const errores = { ...(confirmar.errors ?? {}) };
  if (confirmar.value && contrasena.value !== confirmar.value) {
    confirmar.setErrors({ ...errores, noCoinciden: true });
    return { noCoinciden: true };
  }
  if ('noCoinciden' in errores) {
    delete errores['noCoinciden'];
    confirmar.setErrors(Object.keys(errores).length ? errores : null);
  }
  return null;
};
