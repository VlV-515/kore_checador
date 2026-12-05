import { FormGroup } from '@angular/forms';

/**
 * Marca en cada control el error `servidor` con el mensaje de `ApiError.detalles`. Devuelve cuántos campos marcó,
 * para que la pantalla avise por otro medio lo que no corresponde a ningún campo.
 */
export function aplicarErroresServidor(
  formulario: FormGroup,
  detalles: Record<string, string> | undefined,
): number {
  if (!detalles) return 0;
  let marcados = 0;
  for (const [campo, mensaje] of Object.entries(detalles)) {
    const control = formulario.get(campo);
    if (!control) continue;
    control.setErrors({ ...(control.errors ?? {}), servidor: mensaje });
    control.markAsTouched();
    marcados++;
  }
  return marcados;
}
