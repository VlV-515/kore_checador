import { FormGroup } from '@angular/forms';

/** Marca en cada control el error `servidor` con el mensaje de `ApiError.detalles`. */
export function aplicarErroresServidor(
  formulario: FormGroup,
  detalles: Record<string, string> | undefined,
): void {
  if (!detalles) return;
  for (const [campo, mensaje] of Object.entries(detalles)) {
    const control = formulario.get(campo);
    if (!control) continue;
    control.setErrors({ ...(control.errors ?? {}), servidor: mensaje });
    control.markAsTouched();
  }
}
