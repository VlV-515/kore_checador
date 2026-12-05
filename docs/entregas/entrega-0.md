# Entrega 0 — Base · KE20-9483

## Objetivo

Proyecto Angular 21 (zoneless, signals, OnPush) con Tailwind v4, CDK, Angular Aria, ESLint, Prettier y Vitest;
tokens Ayu día/noche con toggle sin destello y `k-logo`; k-components base (`k-button`, `k-input`, `k-select`,
`k-card`, `k-modal`, `k-toast`, más `k-icon`); esqueleto del backend simulado con `GET /api/v1/salud`;
galería `/componentes`; documentación, skills propias, licencia MIT, README base y deploy a GitHub Pages.

## Commits

```
482e018 feat: add master prompt
ba72f86 docs: ajustar prompt maestro (modo autónomo, trabajo en main y skills instaladas) [KE20-9482]
62c4801 docs(claude): condensar reglas del proyecto en CLAUDE.md [KE20-9483]
5cdb2f1 docs(roadmap): agregar ROADMAP con las 9 entregas [KE20-9483]
fd9d851 build: crear proyecto Angular 21 con el CLI [KE20-9483]
36156ef build: agregar Tailwind CSS v4 con ng add [KE20-9483]
53e3c90 build: instalar @angular/cdk y @angular/aria [KE20-9483]
1c5f4e6 build: configurar angular-eslint con prefijos app/k y OnPush obligatorio [KE20-9483]
5575629 build: configurar Prettier, scripts de formato y .nvmrc con Node 22 [KE20-9483]
da3ba26 docs(skills): agregar skill kore-angular [KE20-9483]
2069f9f docs(skills): agregar skill k-components [KE20-9483]
6bbdffd docs(skills): agregar skill mock-backend [KE20-9483]
84844b9 docs(skills): agregar skill entrega [KE20-9483]
b4c7139 docs(skills): agregar skill revision-ui [KE20-9483]
4c37b53 chore(claude): agregar launch.json con la configuración kore-checador [KE20-9483]
ce66eed feat(tema): agregar tokens Ayu día/noche y script de tema sin destello [KE20-9483]
52e70d1 build: agregar environments, API_URL, HttpClient y locale es-MX [KE20-9483]
a62fb2f feat(utils): agregar utilidades de fecha en hora de México [KE20-9483]
6642648 feat(tema): agregar TemaService con persistencia en localStorage [KE20-9483]
c910a2f chore(brand): copiar logos y favicon de Kore [KE20-9483]
887f636 feat(k-icon): agregar set de íconos SVG inline sin fuentes externas [KE20-9483]
18a5d28 feat(k-logo): agregar logo con mask-image que toma el color del tema [KE20-9483]
9172457 style(k-icon): aplicar Prettier [KE20-9483]
e8803d9 feat(k-button): agregar botón con colores, tamaños, ícono y estado loading [KE20-9483]
55ebb5b feat(k-input): agregar input con ControlValueAccessor y mensajes de error compartidos [KE20-9483]
bfd7d99 refactor(k-input): detectar campo requerido con hasValidator [KE20-9483]
e2af16f feat(k-select): agregar select con Listbox de Angular Aria y overlay del CDK [KE20-9483]
2d4530d feat(k-card): agregar panel bordered con encabezado, acciones y pie [KE20-9483]
cb9f0c0 feat(k-modal): agregar modal con overlay del CDK, FocusTrap y cierre con Esc [KE20-9483]
ff02bfd feat(k-toast): agregar toasts con ToastService y regiones aria-live [KE20-9483]
aea7793 style: aplicar Prettier a index.html y app.config [KE20-9483]
22c711c feat(api): agregar modelos Lista, ApiError y Salud del contrato [KE20-9483]
1bd0117 feat(api): agregar esqueleto del mock-backend con GET /api/v1/salud [KE20-9483]
60753ad feat(api): agregar SaludService [KE20-9483]
58c60a9 feat(k-components): exportar el design system desde index.ts [KE20-9483]
b029498 feat(tema): permitir anidar data-theme para comparar temas [KE20-9483]
895651f feat(tema): agregar toggle día/noche [KE20-9483]
9d79eb3 feat(layout): agregar layout público con marca y toggle de tema [KE20-9483]
1d32c13 feat(app): agregar página 404 [KE20-9483]
01b53d8 feat(componentes): agregar galería del design system [KE20-9483]
c1cbe92 feat(app): configurar rutas lazy y montar k-toast en la raíz [KE20-9483]
32969ec docs(licencia): agregar LICENSE MIT y aclaración de marca [KE20-9483]
7370920 docs(readme): agregar README base [KE20-9483]
07330d5 docs(api): documentar convenciones y GET /api/v1/salud [KE20-9483]
971aaf3 docs: agregar modelo de datos y decisiones [KE20-9483]
864bf11 ci(pages): agregar workflow de deploy a GitHub Pages [KE20-9483]
0e480ed fix(k-select): extender la lista al ancho del disparador [KE20-9483]
d7b1189 fix(layout): mover el foco al contenido desde el skip link sin navegar [KE20-9483]
b44a7c6 fix(k-select): conservar la opción al reelegirla y devolver el foco con Tab [KE20-9483]
1090986 fix(k-toast): pausar el cierre automático con hover o foco y limpiar temporizadores [KE20-9483]
4675e05 fix(k-button): conservar el foco durante loading con aria-disabled [KE20-9483]
fbb47b6 feat(k-card): mostrar estado visual de carga [KE20-9483]
5f359c8 fix(k-input): conservar el borde de error al pasar el puntero [KE20-9483]
ce432f1 fix(k-logo): ocultar a lectores de pantalla cuando no tiene etiqueta [KE20-9483]
9597d77 fix(tema): persistir el tema solo cuando el usuario lo elige [KE20-9483]
3cf5584 fix(api): responder 405, rutas inválidas como 400 y clonar cuerpos en el mock [KE20-9483]
c03ae74 ci(pages): no cancelar un deploy en curso [KE20-9483]
29c90a3 docs(entrega): cerrar entrega 0 [KE20-9483]
```

Nota: el commit de cierre (`docs(entrega): cerrar entrega 0`) se publicó sin este archivo porque la carpeta
`docs/entregas/` no existía; se agrega en un commit posterior sin mover el tag (historial publicado).

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador` (localhost:4200). Dos vueltas: la segunda tras corregir los hallazgos del subagente.

| #   | Paso                                             | Resultado | Observado                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `/componentes`                                   | ✅        | Galería completa: tokens, noche/día lado a lado, logo, botones, formularios, card, modal, toasts y salud de la API (`GET /api/v1/salud` → `ok`, modo `mock`).                                                                                 |
| 2   | Cambiar a día y recargar                         | ✅        | `data-theme="light"` y `localStorage` = `light` tras recargar; sin destello (script inline en `index.html`).                                                                                                                                  |
| 3   | Ruta profunda directa                            | ✅        | `/una/ruta/profunda` muestra la 404 de la SPA. En Pages, `404.html` = `index.html` (workflow).                                                                                                                                                |
| 4   | Enviar formulario vacío                          | ✅        | "Este campo es requerido" en nombre, correo, área y motivo; `aria-invalid` + `aria-describedby`; toast de aviso.                                                                                                                              |
| 5   | Solo teclado; modal atrapa foco y cierra con Esc | ✅        | Enter abre el modal con foco en "Cerrar"; Tab ×5 se queda dentro; Esc cierra y el foco vuelve a "Abrir modal". k-select: flechas/Enter/Esc; Tab cierra y avanza al siguiente campo (vuelta 2). Skip link mueve el foco a `<main>` (vuelta 2). |
| —   | Noche / día                                      | ✅        | Ambos temas; contraste AA calculado (ADR-003).                                                                                                                                                                                                |
| —   | Desktop / 375 px                                 | ✅        | Sin desbordamiento horizontal a 375 px.                                                                                                                                                                                                       |
| —   | Carga / vacío / error                            | ✅        | Botón y card con `loading`; select "Sin opciones"; error de API en la card de salud.                                                                                                                                                          |
| —   | Consola sin errores                              | ✅        | Cero errores; todas las peticiones a `localhost`.                                                                                                                                                                                             |

## Segunda opinión (subagente)

| #   | Hallazgo                                               | Resolución                                                                        |
| --- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| 1   | Skip link `#contenido` navegaba por `<base href>`      | Corregido: el clic mueve el foco a `<main>`.                                      |
| 2   | k-select des-seleccionaba al reelegir la opción actual | Corregido + prueba.                                                               |
| 3   | Tab con la lista abierta perdía el foco                | Corregido: devuelve el foco al disparador y el Tab nativo avanza.                 |
| 4   | Toasts se cierran sin pausa (WCAG 2.2.1)               | Corregido: pausa con hover/foco.                                                  |
| 5   | Toasts por encima del overlay del modal                | Aceptado (ADR-011).                                                               |
| 6   | `k-card` sin estado visual de carga                    | Corregido: opacidad + spinner.                                                    |
| 7   | `loading` en k-button perdía el foco                   | Corregido: `aria-disabled` + bloqueo del clic.                                    |
| 8   | 404 para método no permitido                           | Corregido: 405 documentado.                                                       |
| 9   | `decodeURIComponent` sin control                       | Corregido: 400 `RUTA_INVALIDA`.                                                   |
| 10  | Referencias compartidas entre mock y UI                | Corregido: `structuredClone`.                                                     |
| 11  | `indexOf('/api/v1/')` laxo                             | Corregido: `startsWith`.                                                          |
| 12  | Tema guardado sin elección del usuario                 | Corregido: solo `alternar()` persiste.                                            |
| 13  | `k-logo` con `role="img"` sin nombre                   | Corregido.                                                                        |
| 14  | Hover ocultaba el borde de error                       | Corregido.                                                                        |
| 15  | `aria-live` creado junto con su texto                  | Descartado: el error ya se enlaza con `aria-describedby` y se anuncia al enfocar. |
| 16  | `<li>` "Sin opciones" inválido en listbox              | Corregido.                                                                        |
| 17  | Temporizadores colgados                                | Corregido.                                                                        |
| 18  | `cancel-in-progress: true` en Pages                    | Corregido a `false`.                                                              |

## Decisiones propias

ADR-001 a ADR-011 en `docs/decisiones.md`.

## Pendientes

- Instalar `ayu` (bloqueado por permisos del entorno) y contrastar valores (ADR-002).
