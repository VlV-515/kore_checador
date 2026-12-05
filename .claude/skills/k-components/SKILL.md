---
name: k-components
description: Cómo crear o modificar un k-component del design system de Kore Checador (API estilo ERP, tokens Ayu, estados, accesibilidad con CDK o Angular Aria, prueba unitaria y galería /componentes).
---

# k-components — design system

Ubicación: `src/app/shared/k-components/<k-nombre>/`, exportado desde `src/app/shared/k-components/index.ts`.

## API estilo ERP (misma firma, otra implementación)

Mismo selector y nombres de inputs que los k-components del ERP de Kore (referencia solo lectura en
`/Users/vlv/Sites/Kore/Kore ERP/src/app/shared/k-components/`). Ejemplos ya fijados:

| Componente | Inputs / outputs clave |
|---|---|
| `k-button` | `label` (req), `color: 'primary'\|'secondary'\|'warn'\|…`, `disabled`, `icon`, `loading`, `type` · output `onClick` |
| `k-input` (CVA) | `label`, `placeholder`, `type: text\|number\|email\|password\|textarea`, `rows`, `isReadonly`, `disabled`, `hideError` · outputs `valueChange`, `changed`, `enterPressed`, `blurred`, `focused` |
| `k-select` (CVA) | `label`, `placeholder`, `options: KSelectOption[]`, `multiple`, `disabled`, `hideError` · outputs `selectionChange`, `opened`, `closed` |
| `k-skeleton` | `variante: bloque\|texto\|circulo\|tile`, `ancho`, `alto` |

Si el ERP no tiene el componente, diseña la API en español y con el mismo estilo (inputs cortos, booleanos en positivo).

## Reglas obligatorias

1. **Solo tokens**: clases Tailwind de los tokens semánticos (`bg-surface`, `text-fg`, `text-muted`, `border-line`, `bg-accent`, `text-on-accent`, `text-danger`…). Nunca hex ni colores de la paleta por defecto de Tailwind (`bg-gray-800`).
2. **Estados**: `hover`, `focus-visible` (anillo `ring-accent`), `disabled` (`opacity-50 cursor-not-allowed`), `error` (`border-danger` + mensaje) y `loading` (spinner/skeleton, `aria-busy`).
3. **Accesibilidad WCAG AA**: contraste ≥ 4.5:1 en texto; `aria-*` correctos; foco visible; `label` asociado (`for`/`id` únicos con un contador); modal y drawer con CDK `FocusTrap` (`cdkTrapFocus` + `cdkTrapFocusAutoCapture`), `Esc` cierra y el foco regresa al disparador; toasts en región `aria-live`.
4. **Angular Aria** (`@angular/aria`) como base headless de listbox/combobox (`k-select`), tabs (`k-tabs`) y menús. Overlays con CDK Overlay.
5. Captura = `ControlValueAccessor` con `NgControl` inyectado `{ self: true, optional: true }` y suscripción a `control.events` para refrescar el error ante `markAllAsTouched()` (patrón del ERP).
6. Mensajes de error compartidos en `k-components/k-errores.ts`.
7. OnPush, signals, `host` en el decorador (no `@HostBinding`).

## Pasos

1. `npx ng generate component shared/k-components/k-<nombre> --selector=k-<nombre>`.
2. Implementa la API y los estados con tokens. Íconos con `k-icon` (SVG inline, sin fuentes externas).
3. Exporta en `index.ts`.
4. **Prueba** `k-<nombre>.spec.ts` (Vitest): render, input principal y un caso de a11y o de CVA.
5. **Galería**: agrega una sección en `features/componentes/` con variantes y estados (incluye disabled, error, loading). La galería se revisa en día y noche.
6. `npx ng build`, `npx ng lint`, `npx ng test --watch=false`. Commit: `feat(k-<nombre>): …`.
