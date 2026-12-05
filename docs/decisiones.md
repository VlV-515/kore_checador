# Decisiones (ADRs cortos)

Decisiones menores tomadas durante la construcción (§2.4 del prompt maestro: se deciden, se documentan y se sigue).
Formato: contexto → decisión → consecuencia. Las marcadas con **[validar]** conviene que las revise el responsable.

## ADR-001 · Instalación inicial de npm con `--legacy-peer-deps` (Entrega 0)
- **Contexto:** `ng new` falló en `npm install` con `Cannot read properties of null (reading 'edgesOut')`, un bug de
  npm 10.9 al resolver el peer set de `vitest`.
- **Decisión:** primera instalación con `--legacy-peer-deps` para generar el lockfile y después `npm install`
  normal; se verificó que `npm ci` funciona desde cero (es lo que usa el workflow).
- **Consecuencia:** el lockfile es estándar; no hay `.npmrc` con banderas especiales.

## ADR-002 · Paleta Ayu transcrita sin el paquete `ayu` instalado (Entrega 0) **[validar]**
- **Contexto:** §4 permite `ayu` como devDependency para tomar los colores, pero el entorno de permisos de la sesión
  bloqueó `npm install -D ayu`.
- **Decisión:** los primitivos `--ayu-*` de `src/styles.css` se transcribieron de la paleta oficial de Ayu (MIT):
  noche con los valores de la tabla de §7 (Ayu Dark Bordered) y día con Ayu Light (`#F8F9FA`, `#5C6166`,
  `#FFAA33`, `#399EE6`, `#86B300`, `#FA8D3E`, `#E65050`, `#A37ACC`).
- **Consecuencia:** cero dependencias nuevas. Pendiente: instalar `ayu` y contrastar los valores si se desea.

## ADR-003 · Ajustes de contraste WCAG AA sobre la paleta Ayu (Entrega 0)
- **Contexto:** varios colores de Ayu no llegan a 4.5:1 como texto: `muted` noche (`#565B66` = 2.8:1) y en día
  los colores de estado (`#86B300` = 2.4:1, `#FFAA33` = 1.8:1…).
- **Decisión:** se conservan los primitivos Ayu y los **tokens semánticos** de texto se ajustan sobre el mismo tono
  (misma matiz y saturación, solo luminosidad) hasta ≥ 4.5:1: `muted` noche `#7D8391`; día `muted #697078`,
  `info #1773B4`, `success #5A7800`, `warning #B64F05`, `danger #DA1F1F`, `special #8955BE`, `accent-fg #A35F00`.
  El acento de día (`#FFAA33`) se usa como fondo de botón con texto oscuro (`on-accent`, 8:1).
- **Consecuencia:** AA en ambos temas; el aspecto sigue siendo Ayu.

## ADR-004 · Íconos SVG propios (`k-icon`) (Entrega 0)
- **Contexto:** el ERP usa Material Icons (fuente). Aquí no hay Angular Material ni CDNs (§3, §4).
- **Decisión:** set propio de íconos SVG 24×24 de trazo, dibujados inline desde `k-icons.ts`.
- **Consecuencia:** cero peticiones externas; `icon` en los k-components recibe un nombre tipado (`KIconName`).

## ADR-005 · Tipografía del sistema (Entrega 0)
- **Decisión:** pila `system-ui` / `ui-monospace`; no se descargan fuentes (cumple "sin CDNs, self-hosted" sin peso extra).

## ADR-006 · Nombres de archivo (Entrega 0)
- **Decisión:** componentes con el estilo del CLI v21 (`k-button.ts`, clase `KButton`); services, guards e
  interceptores con el sufijo que pide §9 (`auth.service.ts`, `token.interceptor.ts`).

## ADR-007 · `k-select` sobre Listbox de Angular Aria + overlay del CDK (Entrega 0)
- **Contexto:** el `Combobox` de `@angular/aria` 21 está orientado a inputs con filtro.
- **Decisión:** disparador `role="combobox"` + `ngListbox` (activedescendant, selección explícita) en un
  `cdkConnectedOverlay`. Teclado: flechas/Enter/Espacio abren, Esc cierra y devuelve el foco, typeahead de Aria.
- **Consecuencia:** misma API que el ERP (`options`, `multiple`, CVA) y accesibilidad de Aria.

## ADR-008 · Única importación de `mock-backend` en `app.config.ts` (Entrega 0)
- **Decisión:** el interceptor mock se registra en `app.config.ts` solo con `environment.useMock`. Una regla
  `no-restricted-imports` de ESLint impide importar `mock-backend/` desde cualquier otro archivo (pruebas incluidas,
  que usan `HttpTestingController`).
- **Consecuencia:** la Fase 2 borra la carpeta y esa línea.

## ADR-009 · `k-button` conserva el output `onClick` del ERP (Entrega 0)
- **Decisión:** se desactiva puntualmente `@angular-eslint/no-output-on-prefix` para mantener la API del ERP.
  Se agregan inputs propios: `loading`, `type`, `size`, `block`, `soloIcono`. Colores del ERP soportados:
  `primary`, `secondary`, `warn`, `green`, `orange`, `purple`, `gray`, `transparent`.

## ADR-010 · `data-theme` anidable (Entrega 0)
- **Decisión:** los tokens se declaran en `[data-theme='…']` (no solo `:root`) para que la galería muestre
  noche y día lado a lado. El atributo vive en `<html>` para toda la app.

## ADR-011 · Toasts por encima de los overlays (Entrega 0)
- **Decisión:** `k-toast` vive en la raíz con `z-index` mayor al del overlay del CDK para que un aviso se vea
  incluso con un modal abierto. El botón "Cerrar" del toast queda fuera de la trampa de foco; el toast se cierra
  solo (con pausa al enfocarlo) y no bloquea el modal.
