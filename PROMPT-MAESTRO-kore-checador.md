# Kore Checador — Fase 1 (demo front) · Prompt maestro

> Historia Jira: **KE20-9482**. Este archivo es la fuente de verdad del proyecto; `CLAUDE.md` lo resume como reglas.
> Responde siempre en **español latinoamericano**.
>
> - **Carpeta:** `~/Sites/SideProjects/kore_checador_local` (raíz del proyecto Angular; no crees subcarpeta).
> - **Repo:** `https://github.com/VlV-515/kore_checador`, rama `main` (ya existe con los commits `INIT` y `feat: add master prompt`).
> - **Pages:** `https://vlv-515.github.io/kore_checador/` · `base-href` = `/kore_checador/`.

## 1. Qué construimos y por qué

**Kore Checador** es un checador remoto para cumplir el **registro electrónico de jornada** (LFT art. 132 fr. XXXIV, obligatorio desde el **1-ene-2027**). El incumplimiento se multa con 250 a 5,000 UMA (art. 994 fr. IV Bis). Somos ~20 personas **remotas**, con **horario flexible**, de varias áreas (SCM, WMS, ERP, POS…).

La **Fase 1** es un **demo solo front** en GitHub Pages para que jefatura apruebe la propuesta. Si se aprueba, el código pasa tal cual a Bitbucket (`kore_checador`) y en la **Fase 2** se conecta a un back Go con Postgres. Ese es el criterio de diseño número uno:

> **La Fase 2 solo debe quitar el interceptor mock y cambiar `apiUrl`.** Ningún componente, service ni modelo cambia.

## 2. Cómo trabajamos (obligatorio)

### 2.1 Todo en `main`; la trazabilidad la dan los commits
- **No crees ramas ni PRs.** Todo se trabaja directo en `main`, con historial **lineal**. Este historial se migrará tal cual a Bitbucket, así que se cuida como entregable:
  - Prohibido: `merge`, `rebase`, `commit --amend` sobre commits ya empujados, `push --force` y `reset --hard` sobre historial publicado.
  - Los ajustes que pida en revisión van como **commits nuevos**, nunca reescribiendo los anteriores.
- **Commits atómicos:** un commit por unidad lógica (un componente, un handler con su contrato, una pantalla, un ajuste), nunca "todo lo de la entrega" en un solo commit. Cada commit compila por sí solo.
- **Formato:** Conventional Commits en español, en imperativo, con la llave Jira de la subtarea al final:
  ```
  feat(auth): agregar pantalla de login [KE20-9484]
  fix(k-input): mostrar error al perder el foco [KE20-9483]
  docs(api): documentar POST /api/v1/checadas [KE20-9485]
  ```
  Tipos: `feat`, `fix`, `refactor`, `style`, `test`, `docs`, `chore`, `ci`, `build`. El scope es la feature o el componente. Si hace falta, agrega un cuerpo que explique el **porqué**.
- Antes de cada commit: `ng build` (o `npx tsc --noEmit`) y lint del área tocada. No commitees `node_modules`, `dist` ni `.angular`.

### 2.2 Modo autónomo: tú construyes, tú revisas, tú sigues
Trabajas las **9 entregas en orden (§10), de corrido y sin esperar mi OK entre una y otra**. Tú eres quien revisa y aprueba cada entrega con evidencia real (app levantada y probada en el navegador). A mí solo me buscas en los casos de §2.4 o al terminar todo.

**Ciclo de cada entrega:**
1. **Construye** con commits atómicos (§2.1).
2. **Verificación automática:** `ng build` sin errores ni warnings, `ng lint` limpio y tests (Vitest) en verde.
3. **Revisión en vivo (obligatoria, no la saltes):**
   - Levanta el dev server tú mismo con la configuración `kore-checador` de `.claude/launch.json` (herramienta de preview del navegador integrado; si no está disponible, `npx ng serve` en segundo plano).
   - Ejecuta **cada paso de la checklist de revisión de §10** en el navegador: haz clic, escribe, navega con teclado y revisa la consola (cero errores).
   - Revisa **día y noche**, **desktop y móvil (375 px)** y los estados de **carga, vacío y error**.
   - Lee el texto y la estructura con las herramientas de lectura de página; usa screenshots solo para juzgar lo visual.
4. **Segunda opinión:** lanza un subagente revisor **sin tu conclusión**: dale el diff de la entrega (`git diff entrega-<N-1>..HEAD`; en la Entrega 0, desde el commit `INIT`), la sección de §10 y las reglas de §5, §6 y §7, y pídele hallazgos concretos.
   - Corrige lo que sea real.
   - Lo que descartes, anótalo con su porqué.
5. **Juicio:**
   - Si algo falla, corrige con commits nuevos y **repite desde el paso 2**.
   - Máximo **3 vueltas** por entrega; si a la tercera sigue fallando, es un bloqueo (§2.4).
6. **Cierre:**
   1. Crea `docs/entregas/entrega-N.md` con:
      - Objetivo y llave Jira.
      - Commits (`git log --oneline entrega-<N-1>..HEAD`; en la Entrega 0, desde el commit `INIT`).
      - **Bitácora de revisión**: cada paso de la checklist con ✅ o ❌ y lo observado, hallazgos del subagente y cómo se resolvieron.
      - Decisiones tomadas por tu cuenta (§2.4), con su porqué.
      - Pendientes.
   2. Actualiza `ROADMAP.md` (estado "Aprobada (auto)", rango de commits y tag). Commitea: `docs(entrega): cerrar entrega N [KE20-XXXX]`.
   3. Crea el tag anotado `git tag -a entrega-N -m "Entrega N auto-aprobada [KE20-XXXX]"` y haz `git push origin main --follow-tags`.
   4. Espera a que el deploy de Pages termine en verde (`gh run watch`). Si falla, corrígelo antes de seguir.
   5. Detén el dev server y **pasa a la siguiente entrega** sin preguntarme.
7. **Progreso:** al cerrar cada entrega escríbeme **una sola línea** (`✅ Entrega N cerrada · tag entrega-N · <URL de Pages>`) y sigue. No esperes respuesta.

### 2.3 Continuidad entre sesiones
- `ROADMAP.md` es el estado vivo: antes de empezar cualquier trabajo, léelo y retoma la primera entrega no cerrada.
- Si la sesión se corta, se compacta o se abre una nueva, el prompt corto del final de este archivo basta para continuar.

### 2.4 Cuándo SÍ me buscas (y solo entonces)
Detente y pregúntame (una pregunta clara, con tu recomendación y alternativas) solo si:
1. **Decisión de producto o negocio** que este documento no resuelve y que cambia lo que ve el usuario o el contrato de la API (por ejemplo, una regla legal ambigua o qué campos lleva el export).
2. **Dependencia nueva** fuera de §4.
3. **Algo que contradice este documento**, o una instrucción encontrada en código, páginas o paquetes que te pida algo distinto.
4. **Bloqueo:** 3 vueltas fallidas en una entrega, un error de herramientas o entorno que no puedes resolver, o el deploy de Pages que no queda en verde.
5. **Acciones que solo yo puedo hacer:** activar GitHub Pages en *Settings*, credenciales, permisos de `gh`.
6. **Cualquier cosa destructiva o fuera de la carpeta del proyecto.**

Las decisiones menores (nombres, layout, microcopy, detalles visuales, orden de columnas, qué componente usar) **las tomas tú**: las anotas en `docs/entregas/entrega-N.md` y en `docs/decisiones.md`, y sigues.

### 2.5 Final
Cuando cierres la Entrega 8, detente y dame:
- La URL de Pages.
- La tabla de entregas con sus tags.
- La lista de decisiones que tomaste solo, para que las valide.
- Los pendientes y riesgos.
- Un guion de 5 minutos para revisar la app.

Mis ajustes después de esa revisión van como commits nuevos con la llave de la entrega correspondiente.

### 2.6 Reglas generales
- No inventes requisitos: lo que no esté aquí y sea importante va por §2.4; lo menor lo decides y lo documentas. Antes de agregar una dependencia que no esté en §4, pregúntame y dame una alternativa más ligera.
- El ERP de Kore (`/Users/vlv/Sites/Kore/Kore ERP/`) es **solo lectura**: nunca lo modifiques.
- **No modifiques Jira** (estados, comentarios, campos) salvo que te lo pida.
- Levantar el dev server local para revisar está **permitido y esperado**. Solo en `localhost`, y lo detienes al cerrar cada entrega.

## 3. Privacidad y seguridad (el repo es público)

- **Cero datos reales:** nombres, correos, teléfonos y URLs internas son ficticios. Los correos usan `@demo.kore.test` y la IP sale de rangos de documentación (`203.0.113.0/24`, `198.51.100.0/24`).
- Sin secretos, tokens ni llaves en el repo. Ninguna llamada a servicios externos en runtime: sin analytics, sin CDNs de fuentes (fuentes self-hosted) y sin APIs.
- Las contraseñas del mock existen solo para el demo y se muestran en el aviso "Modo demo" del login. En el mock se comparan con un hash SHA-256, nunca en texto plano en los componentes.
- En los commits no pongas correos ni nombres reales. Usa el `git config` que ya existe.
- Algunas skills instaladas (`design`, `banner-design`, `brand`) traen scripts que generan imágenes con APIs externas (Gemini y otras). **No los ejecutes ni pidas llaves de API**: el diseño sale de los tokens de §7 y del logo del ERP.

## 4. Stack

- **Angular 21:** standalone, **zoneless**, signals (`signal`, `computed`, `effect` con moderación, `resource` o `httpResource` si conviene), `ChangeDetectionStrategy.OnPush`, `inject()`, `input()/output()/model()`, control flow `@if/@for/@switch`, `@defer` donde ayude y lazy routes por feature.
- **Formularios:** Reactive Forms tipados. Los k-components de captura implementan `ControlValueAccessor`.
- **TypeScript `strict`**, sin `any`, con `angular-eslint`, Prettier y Vitest.
- **Tailwind CSS v4** (configuración CSS-first con `@theme`, instalado con `npx ng add tailwindcss`) + **Angular CDK** (overlay, a11y/`FocusTrap`, portal, layout) + **Angular Aria** (`@angular/aria`, directivas headless accesibles para listbox, combobox, menu, tabs y grid; úsalas como base de `k-select`, `k-tabs` y menús). **Sin Angular Material.**
- **Dependencias permitidas:** `@angular/cdk`, `@angular/aria`, `tailwindcss`, `ayu` (devDependency, para tokens). Cualquier otra (por ejemplo, para PDF) se consulta conmigo (§2.4).
- Genera el código con el Angular CLI (`npx ng generate ...`) y luego ajústalo, como indica la skill `angular-new-app`.
- **i18n:** la UI está en es-MX. Las fechas se guardan en UTC ISO-8601 y se muestran en `America/Mexico_City` con `Intl.DateTimeFormat`, con locale `es-MX` registrado.
- **Nombres de dominio en español:** `persona`, `checada`, `solicitud`, `area`, `invitacion`, `bitacora`, `confirmacionSemana`. El código técnico va en inglés solo donde Angular lo impone.

## 5. Arquitectura del mock (contrato para el back Go)

- Los services usan `HttpClient` contra `${environment.apiUrl}/api/v1/...`. En el demo, `apiUrl = ''`.
- `src/app/mock-backend/mock-backend.interceptor.ts` atrapa `/api/v1/**`, despacha a `handlers/<recurso>.handler.ts` (uno por recurso, como un controller Go) y responde desde `mock-db.ts`, con latencia simulada de 200 a 600 ms.
- Se registra en `app.config.ts` **solo si `environment.useMock`**. Ningún archivo fuera de `mock-backend/` puede importar algo de ahí.
- **Las reglas "de servidor" viven en el handler**, nunca en el componente: hora de la checada, IP, user-agent (tomado del header del request), validaciones, permisos por rol, hash, generación de tokens y escritura en la bitácora.
- **JSON en camelCase.** Las fechas van como string ISO-8601 UTC.
- **Listas:** `{ items, total, pagina, tamanoPagina }`.
- **Errores:** status HTTP real (400, 401, 403, 404, 409, 422) con cuerpo `{ codigo: string, mensaje: string, detalles?: Record<string,string> }`.
- **Auth:** `POST /api/v1/auth/login` devuelve `{ token, persona }`. Las demás llamadas llevan `Authorization: Bearer <token>`, que agrega `token.interceptor`. El token es un JWT falso (header.payload.firma con base64), con `sub`, `rol` y `exp`.
- **Interceptor de errores global:** 401 lleva al login con mensaje "Sesión expirada", 403 muestra un toast y 5xx un toast genérico.
- **Semilla relativa a "hoy":** `mock-db` **genera** el historial de las últimas 2 semanas en función de la fecha actual, a partir de `assets/mock/*.json` (personas, áreas, configuración y patrones de horario), para que el demo siempre se vea vigente. Usa un generador pseudoaleatorio con semilla fija, para que todos vean los mismos datos.
- **Recarga:** los datos vuelven a la semilla. El token se guarda en `sessionStorage` para no perder la sesión del usuario semilla al recargar. El tema se guarda en `localStorage`.
- **Cada endpoint se documenta en `docs/api-contrato.md`** con método, ruta, rol requerido, request, response, errores y reglas de negocio. Ese archivo es lo que implementará el back Go.

## 6. Design system: k-components

- Todo el UI se arma con componentes `k-*` en `src/app/shared/k-components/`, exportados desde `index.ts`. Ninguna pantalla usa HTML "crudo" para controles que ya tienen un `k-*`.
- **Misma API que los k-components del ERP de Kore** (mismos selectores y nombres de inputs), pero implementados con Tailwind + CDK. Lee como referencia, solo lectura:
  - `/Users/vlv/Sites/Kore/Kore ERP/src/app/shared/k-components/CLAUDE.md`
  - `/Users/vlv/Sites/Kore/Kore ERP/src/app/shared/k-components/k-button/`, `k-input/`, `k-select/`, `k-skeleton/`, `k-snackbar/`, `k-modal-confirmar/`
  - Por ejemplo: `k-button` tiene `color`, `disabled`, `icon`; `k-input` (CVA) tiene `label`, `placeholder`, `type`, `isReadonly`, `hideError`; `k-select` (CVA) tiene `options: KSelectOption[]`, `multiple`.
- **Catálogo objetivo** (cada entrega crea los que necesita): `k-button`, `k-input`, `k-select`, `k-datepicker`, `k-checkbox`, `k-card`, `k-badge`, `k-avatar`, `k-table`, `k-pagination`, `k-modal`, `k-confirm-dialog`, `k-drawer`, `k-toast`, `k-tabs`, `k-empty-state`, `k-stat`, `k-timeline`, `k-skeleton`.
- **Reglas de cada componente:**
  - Solo tokens, nunca hex.
  - Estados `hover`, `focus-visible`, `disabled`, `error` y `loading`.
  - Accesibilidad **WCAG AA**: contraste, `aria-*`, foco visible y trampa de foco en modal y drawer (CDK `FocusTrap`), `Esc` para cerrar, y `aria-live` en los toasts.
  - Una prueba unitaria por componente.
- **Galería `/componentes`:** muestra todos los k-components con sus variantes y estados en los dos temas. Se actualiza en cada entrega.

## 7. Tema: Ayu Dark Bordered (noche, default) / Ayu Light (día)

- Toma los colores oficiales del paquete npm `ayu` (MIT) y crea **tokens semánticos** como variables CSS en `:root[data-theme='dark']` y `:root[data-theme='light']`, expuestos en `@theme` de Tailwind (`bg-surface`, `text-muted`, `border-line`…):

  | Token | Uso | Noche (verificar contra `ayu`) |
  |---|---|---|
  | `bg` | fondo de la app | `#0D1017` |
  | `surface` | cards, sidebar, topbar | `#0F131A` |
  | `line` | bordes (el estilo "bordered") | `#1B1F29` |
  | `fg` / `muted` | texto principal / secundario | `#BFBDB6` / `#565B66` |
  | `accent` | botón primario, foco | `#E6B450` |
  | `info` | links, "en jornada" | `#59C2FF` |
  | `success` | entrada, aprobado | `#AAD94C` |
  | `warning` | alertas de horas | `#FF8F40` |
  | `danger` | salida, rechazado, errores | `#F07178` |
  | `special` | comida, rol admin | `#D2A6FF` |

  Para el día, usa los equivalentes de **Ayu Light**.
- **Estilo bordered:** paneles separados por bordes de 1 px con el token `line`, radios moderados y casi sin sombras.
- **Toggle día/noche** en el topbar: el estado inicial sale de `prefers-color-scheme`, se guarda en `localStorage` y aplica `data-theme` en `<html>`. Un script inline en `index.html` lo aplica **antes** de pintar, para evitar el destello de tema equivocado.
- **Logo:** copia `/Users/vlv/Sites/Kore/Kore ERP/src/assets/img/logo.png` (cubo) y `logo-kore.png` a `src/assets/brand/`, y `/Users/vlv/Sites/Kore/Kore ERP/src/favicon.ico` a `public/`. Los logos son **blancos con fondo transparente**: píntalos con `mask-image` y `background-color: currentColor` dentro de un componente `k-logo`, para que tomen el color del tema.

## 8. Dominio y reglas de negocio

- **Personas:** usuarios propios del checador (no usan la cuenta Kore). Tienen rol `empleado` o `admin`, un `area` y un estado `invitado`, `activo` o `baja`.
- **Invitación:** el admin captura nombre, correo, área y rol, y se genera un token de un solo uso con vigencia de 72 h, que llega por correo simulado. En `/activar/:token` la persona crea su contraseña (mínimo 10 caracteres) y **acepta el aviso de privacidad y el acuerdo de registro de jornada**. La fecha de aceptación se guarda.
- **Recuperación de contraseña:** token de un solo uso con vigencia de 1 h, también por correo simulado. El login falla con un mensaje genérico, sin revelar si el correo existe.
- **Baja:** impide el login y **no borra nada** (art. 804: conservar el último año y uno más). El admin no puede darse de baja ni quitarse el rol a sí mismo.
- **Checada:** `{ id, personaId, tipo: ENTRADA|SALIDA|INICIO_COMIDA|FIN_COMIDA, ts, ip, userAgent, origen: web|slack, hash, hashPrev, corrigeA? }`.
  - Es **append-only**: nunca se edita ni se borra.
  - La secuencia válida es fuera → ENTRADA → (INICIO_COMIDA → FIN_COMIDA)* → SALIDA → fuera. Una secuencia inválida responde 409.
  - `hash = SHA-256(JSON canónico {personaId, tipo, ts, ip, userAgent, origen, corrigeA, hashPrev})`, calculado con Web Crypto. La cadena es por persona.
- **Solicitud de corrección:** la crea el empleado (tipo, fecha y hora propuestas, motivo de al menos 10 caracteres). El admin aprueba, lo que crea una checada nueva con `corrigeA`, o rechaza con un comentario obligatorio.
- **Confirmación de semana:** las semanas van de lunes a domingo. Solo se pueden confirmar semanas cerradas y sin solicitudes pendientes. Se guarda la fecha y hora de aceptación, que respalda la prueba plena del registro.
- **Horas:** se cuenta de ENTRADA a SALIDA menos la comida. Las jornadas que cruzan medianoche se asignan al día de la entrada.
- **Alertas** (umbrales configurables): jornada abierta de más de 12 h, semana sobre el **límite de 46 h** (2027), y semana anterior sin confirmar.
- **Bitácora:** `{ id, ts, actorId, accion, entidad, entidadId, antes?, despues? }`. Se registran login, checadas, solicitudes, personas, invitaciones y configuración.
- **Semilla:** 2 admins y ~20 empleados ficticios en 5 o 6 áreas, con patrones flexibles y variados. Incluye a propósito una jornada abierta, una persona sobre el límite, solicitudes pendientes y una invitación pendiente.

## 9. Estructura

```
src/app/
  app.config.ts · app.routes.ts
  core/
    auth/        auth.service.ts (interfaz + impl HTTP), auth.guard.ts, role.guard.ts, token.interceptor.ts
    http/        error.interceptor.ts, api.config.ts
    models/      persona, area, checada, solicitud, confirmacion-semana, bitacora, configuracion, api (Lista, ApiError)
    services/    checadas, personas, invitaciones, solicitudes, reportes, bitacora, configuracion, tema
    utils/       fechas-mx.ts, horas.ts, hash.ts
  mock-backend/  mock-backend.interceptor.ts, mock-db.ts, semilla.ts, handlers/*.handler.ts   ← se elimina en Fase 2
  shared/        k-components/, pipes/ (duracion, horaMx), directives/
  layout/        shell/ (sidebar + topbar por rol), public-layout/
  features/
    auth/        login, activar-cuenta, recuperar, restablecer
    empleado/    checar (home), mi-registro, mis-solicitudes
    admin/       tablero (home), personas, registros, solicitudes, bitacora, configuracion
    legal/       aviso-privacidad
    demo/        bandeja-correo, slack-simulado, demo-toolbar
    componentes/ galería
src/assets/      brand/, mock/
public/          favicon.ico
docs/            api-contrato.md, modelo-datos.md, decisiones.md (ADRs cortos), entregas/entrega-N.md
.github/workflows/deploy.yml
.claude/skills/  instaladas (angular-developer, angular-new-app, design-system, ui-ux-pro-max…) + propias (§11)
CLAUDE.md · ROADMAP.md · README.md · PROMPT-MAESTRO-kore-checador.md
```

## 10. Entregas (subtareas de KE20-9482)

Cada entrega deja la app desplegable y usable hasta donde va. Si tienes acceso a Jira (kore.atlassian.net), contrasta con la subtarea. Si no, esto basta.

### Entrega 0 — KE20-9483 · Base
- **Alcance:**
  - Proyecto Angular 21, Tailwind v4 + CDK, ESLint, Prettier y Vitest.
  - Tokens Ayu y toggle sin destello, `k-logo`.
  - `k-button`, `k-input`, `k-select`, `k-card`, `k-modal`, `k-toast`.
  - Esqueleto del `mock-backend` con `GET /api/v1/salud` de prueba.
  - Galería `/componentes`, `CLAUDE.md`, `ROADMAP.md`, `docs/` y skills (§11).
  - `LICENSE` (MIT) y README base (§10b).
  - Deploy a Pages: `.github/workflows/deploy.yml`, que se dispara con push a `main` y con `workflow_dispatch`. Hace build con `--base-href /kore_checador/`, copia `index.html` a `404.html` y publica con `actions/upload-pages-artifact` + `actions/deploy-pages`. Usa la versión de Node de `.nvmrc` (22).
- **Criterios:**
  - Compila sin warnings.
  - El tema persiste al recargar y no hay hex en los componentes.
  - `k-input` y `k-select` funcionan con Reactive Forms y muestran errores.
  - Las rutas profundas no dan 404 en Pages.
- **Revisión:**
  1. `/componentes` en Pages.
  2. Cambiar a día y recargar.
  3. Abrir una ruta profunda directo.
  4. Enviar un formulario vacío.
  5. Navegar solo con teclado; el modal atrapa el foco y cierra con Esc.

### Entrega 1 — KE20-9484 · Autenticación y shell
- **Alcance:**
  - Login (con aviso "Modo demo" y credenciales), activar invitación, recuperar y restablecer contraseña, logout.
  - Guards de sesión y de rol.
  - Shell con sidebar y topbar por rol, toggle de tema y avatar con menú.
  - Aviso de privacidad.
  - Bandeja de correo simulada (botón flotante de demo).
- **Criterios:**
  - Un error de login no revela si el correo existe.
  - El empleado no entra a `/admin`.
  - Las invitaciones vencidas o usadas se rechazan.
  - La recuperación funciona una sola vez.
  - Los services solo llaman a `/api/v1`.
- **Revisión:**
  1. Entrar como admin y como empleado.
  2. Probar `/admin` siendo empleado.
  3. Contraseña incorrecta.
  4. Activar una invitación desde la bandeja y reusar el link.
  5. Recuperar la contraseña.
  6. Hacer logout y presionar atrás en el navegador.

### Entrega 2 — KE20-9485 · Checar (home del empleado)
- **Alcance:**
  - Botón grande con la acción válida según el estado.
  - Reloj en vivo, timeline del día y horas acumuladas.
  - Detalle de la checada (IP, user-agent, hash).
  - `k-timeline`, `k-badge`, `k-stat`.
  - **Mobile-first**, porque mucha gente checará desde el celular.
- **Criterios:**
  - La hora la asigna el handler.
  - `hashPrev` coincide con el hash anterior.
  - Las horas descuentan la comida.
  - Una secuencia inválida da 409 y un toast.
- **Revisión:**
  1. Registrar Entrada.
  2. Registrar inicio y fin de comida.
  3. Registrar Salida.
  4. Ver el detalle con el hash.
  5. Forzar una secuencia inválida.
  6. Revisar en móvil y en los dos temas.

### Entrega 3 — KE20-9486 · Mi registro y solicitudes
- **Alcance:**
  - Semana con horas por día y total contra el límite, y navegación entre semanas.
  - Confirmar semana.
  - Mis solicitudes (crear y ver estado).
- **Criterios:**
  - Solo se confirman semanas cerradas y sin pendientes.
  - El motivo es obligatorio.
  - La solicitud nunca modifica el original.
- **Revisión:**
  1. Navegar a la semana anterior.
  2. Confirmarla.
  3. Intentar confirmar la semana en curso.
  4. Crear una solicitud sin y con motivo.
  5. Intentar confirmar una semana con pendientes.

### Entrega 4 — KE20-9487 · Tablero admin
- **Alcance:**
  - En jornada, en comida o fuera ahora.
  - KPIs del día y de la semana.
  - Alertas con link.
  - Filtro por área.
  - Skeletons y estados vacíos.
- **Criterios:**
  - Los conteos cuadran con las checadas.
  - Las alertas usan la configuración.
  - El filtro afecta todo.
  - Se actualiza sin recargar al checar.
- **Revisión:**
  1. Ver el tablero.
  2. Filtrar por área.
  3. Checar como empleado y volver.
  4. Hacer clic en una alerta.
  5. Seleccionar un área vacía.

### Entrega 5 — KE20-9488 · Personas y áreas
- **Alcance:**
  - Lista con filtros y búsqueda (`k-table`, `k-pagination`).
  - Invitar desde un drawer; reenviar o cancelar la invitación.
  - Baja, cambio de rol o área.
  - Catálogo de áreas.
- **Criterios:**
  - No se puede invitar un correo duplicado.
  - La baja conserva los registros.
  - Todo queda en la bitácora.
  - El admin no puede darse de baja a sí mismo.
- **Revisión:**
  1. Invitar a una persona.
  2. Invitar un correo duplicado.
  3. Reenviar y luego cancelar la invitación.
  4. Dar de baja a alguien e intentar entrar con esa cuenta.
  5. Cambiar el área de alguien.
  6. Intentar darse de baja a uno mismo.

### Entrega 6 — KE20-9489 · Solicitudes admin, registros y export
- **Alcance:**
  - Aprobar o rechazar solicitudes.
  - Consulta por persona y periodo, con las correcciones vinculadas.
  - Exportación CSV (con BOM UTF-8 para Excel) y PDF.
- **Criterios:**
  - Aprobar crea una checada con `corrigeA`.
  - El rechazo exige comentario.
  - El export incluye nombre, área, fecha, horas, origen, IP, si fue corregida y la confirmación semanal, en hora de México.
- **Revisión:**
  1. Aprobar una solicitud.
  2. Rechazar sin comentario.
  3. Exportar un mes a CSV y abrirlo en Excel.
  4. Exportar a PDF.

### Entrega 7 — KE20-9490 · Bitácora y configuración
- **Alcance:**
  - Bitácora con filtros.
  - "Verificar integridad" (recalcula la cadena por persona).
  - Configuración: límite semanal, umbrales y retención.
- **Criterios:**
  - La verificación reporta OK o la primera checada rota.
  - La configuración se valida (límite entre 1 y 48) y recalcula las alertas.
  - Los cambios quedan en la bitácora.
- **Revisión:**
  1. Filtrar por usuario.
  2. Verificar integridad.
  3. Alterar una checada con la barra de demo y verificar de nuevo.
  4. Cambiar el límite a 40.
  5. Capturar 60.

### Entrega 8 — KE20-9491 · Demo final
- **Alcance:**
  - Slack simulado: modal estilo chat (sin copiar la marca de Slack) donde `/checar entrada|salida|comida|estado` responde como bot y registra con `origen: slack`.
  - Barra de demo: cambiar de usuario, reset, abrir correo o Slack, y alterar una checada.
  - Semilla pulida.
  - `docs/api-contrato.md` completo.
  - README final según §10b (con capturas en día y noche) y `docs/guion-presentacion.md`.
- **Criterios:**
  - La barra de demo solo existe con `environment.demo`.
  - Lighthouse con accesibilidad de al menos 90.
  - Sin errores en consola al seguir el guion.
- **Revisión:**
  1. `/checar entrada` en Slack y luego verlo en Checar y en el tablero.
  2. Un comando inválido.
  3. Reset.
  4. Seguir el guion completo.

## 10b. README y licencia (el repo es público: que se venda solo)

Alguien que llegue al repo sin contexto debe entender en 10 segundos qué es, verlo funcionando y querer probarlo, inspirarse o hacer un fork.

- **Licencia:** `LICENSE` con **MIT**, `Copyright (c) 2026 VlV-515`. Usa el handle de GitHub, no un nombre real.
- **Marca:** el logo y la marca Kore **no** entran en la licencia MIT. Agrega `src/assets/brand/README.md` con esa aclaración y explica en el README cómo reemplazarlos en un fork.
- **Cuándo:** en la **Entrega 0** crea `LICENSE` y un README base (qué es, demo, stack, cómo correrlo). **Cada entrega** agrega su feature al README. En la **Entrega 8** se pule a versión final con capturas.
- **Contenido del README final** (en español, con un resumen corto en inglés al inicio para que lo encuentren de fuera):
  1. **Hero:** logo, nombre, tagline de una línea (por ejemplo: "Checador remoto open source para cumplir el registro electrónico de jornada en México") y badges (deploy de Pages, licencia MIT, Angular 21, Tailwind v4, "100 % front · sin backend").
  2. **Botón "Ver demo en vivo"** con la URL de Pages y una tabla de usuarios demo (admin y empleado).
  3. **Capturas:** un GIF o captura principal de Checar, y luego tablero, mi registro y Slack simulado, en **noche y día** lado a lado.
     - Tómalas tú con el navegador integrado y la semilla ficticia, y guárdalas en `docs/img/` (PNG o WebP optimizados, menos de 300 KB cada una).
  4. **Por qué existe:** la reforma LFT art. 132 fr. XXXIV (vigente desde 2027) en 3 líneas, el problema de los equipos remotos y lo que resuelve.
  5. **Features** en viñetas con emoji moderado: checada con hash encadenado, confirmación semanal, correcciones auditadas, tablero en vivo, export CSV/PDF, bitácora con verificación de integridad, invitaciones, tema Ayu día/noche y simulación de Slack.
  6. **Cómo funciona:** diagrama Mermaid (componente → service → `HttpClient` → interceptor mock ↔ `mock-db`, y en la Fase 2 → back real). Explica por qué el mock es el contrato de la API.
  7. **Inicio rápido:** requisitos (Node 22), `npm ci`, `npm start`, `npm test` y build para Pages.
  8. **Haz tu fork:** cómo adaptarlo a tu empresa: cambiar logo y tokens, áreas y límite semanal, apagar el mock y apuntar `apiUrl` a tu backend siguiendo `docs/api-contrato.md`.
  9. **Stack y estructura** (resumen de §4 y §9), **design system** (k-components y galería `/componentes`) y **roadmap** (Fase 2: back Go + Postgres, correos reales, bot de Slack).
  10. **Aviso legal:** "No es asesoría legal; valida con tu área jurídica y con las disposiciones de la STPS".
  11. **Licencia** MIT y créditos (paleta Ayu, con su licencia MIT).
- **Tono:** claro, con orgullo y sin humo. Nada de datos reales ni referencias internas de la empresa (§3).
- **Criterio de cierre de la Entrega 8:** el README se ve bien en GitHub (revísalo en el repo después del push), todas las imágenes cargan y los links funcionan.

## 11. Skills

### 11.1 Ya instaladas en `.claude/skills/` (úsalas, no las dupliques)
| Skill | Para qué | Cómo usarla aquí |
|---|---|---|
| `angular-developer` | Guía oficial de Angular (signals, forms, routing, DI, testing, **Angular Aria**) | Consúltala antes de escribir componentes, services, rutas y pruebas |
| `angular-new-app` | Crear la app con el CLI | Solo en la Entrega 0 (ver §12) |
| `design-system` | Arquitectura de tokens (primitivo → semántico → componente) | Para estructurar los tokens Ayu de §7 |
| `ui-ux-pro-max` | Criterios de UX, layouts y dashboards | Para el tablero, las tablas y los formularios. **La paleta ya está decidida (Ayu)**: no propongas otra |
| `ui-styling` | Tailwind y accesibilidad | Usa solo lo de Tailwind y a11y. **Ignora shadcn/Radix/React**: aquí es Angular |
| `design`, `brand`, `banner-design`, `slides` | Logos, banners y presentaciones con IA externa | **No usar** (§3). Excepción: `slides` solo si te pido la presentación para jefatura |
| `caveman` | Estilo de respuesta | `CLAUDE.md` lo pide en modo ultra: comprime el chat, **siempre en español**. Docs, commits y código se escriben normal |

### 11.2 Propias del proyecto (créalas en la Entrega 0, en `.claude/skills/<nombre>/SKILL.md`)
- **`kore-angular`:** convenciones de §4 y cómo crear una feature (ruta lazy, modelo, service, página, prueba). Enlaza a `angular-developer` en lugar de repetirla.
- **`k-components`:** cómo crear o modificar un componente (API estilo ERP, tokens, estados, a11y con CDK o Aria, prueba y galería).
- **`mock-backend`:** cómo agregar un endpoint (handler, reglas de servidor, errores, bitácora, contrato). Recuerda que la Fase 2 solo cambia la URL.
- **`entrega`:** ciclo de §2.2 (construir, verificar, revisión en vivo, segunda opinión, juicio, cierre, tag, push y seguir) y criterios de §2.4 para escalar.
- **`revision-ui`:** cómo revisar en vivo: levantar el preview, recorrer la checklist, día y noche, 375 px y desktop, teclado, estados de carga, vacío y error, contraste y consola limpia. Incluye la plantilla de la bitácora de revisión.

## 12. Lo que harás ahora, en esta primera sesión

1. **Verifica el entorno.** Ya está confirmado: Node 22.23, npm 10.9, Angular CLI 21.2, `gh` autenticado como `VlV-515`, repo en `main` con `origin`. Solo confirma que el árbol está limpio (`git status`).
2. **Ajusta `CLAUDE.md`**, que ya existe: **conserva** la línea de `caveman` y agrégale este contexto **condensado como reglas** (idioma, §2, §3, §5, §6 y §7 en viñetas, con enlace a este archivo para el detalle). Crea `ROADMAP.md` (las 9 entregas como checklist: llave Jira, estado `Pendiente | En curso | Aprobada (auto) | Bloqueada`, rango de commits y tag). Commits separados.
3. **Crea la app en esta misma carpeta**, siguiendo la skill `angular-new-app`:
   - `npx ng new kore-checador --directory=. --skip-git --style=css --routing --ssr=false --prefix=app --ai-config=none --interactive=false`.
   - `--ai-config=none` es para no pisar `CLAUDE.md` ni las skills, y `--skip-git` porque el repo ya existe.
   - Si el CLI se niega por los archivos existentes, dime el error antes de improvisar.
   - Después: `npx ng add tailwindcss`, instala `@angular/cdk` y `@angular/aria`, configura ESLint (`ng add angular-eslint`), Prettier y `.nvmrc` (22).
   - Commit por cada paso.
4. Crea las skills de §11.2.
5. Crea `.claude/launch.json` con una configuración `kore-checador` (`npx ng serve --port 4200`, puerto 4200) para que la revisión en vivo use el preview del navegador integrado.
6. **GitHub Pages ya está habilitado** con fuente GitHub Actions (`build_type: workflow`). No toques la configuración del repo; solo hace falta el workflow.
7. Ejecuta la **Entrega 0 (KE20-9483)** completa con el ciclo de §2.2 y **sigue de corrido con las entregas 1 a 8**. Me buscas solo por §2.4 o al final (§2.5).

---

## Prompt corto para retomar (si la sesión se corta o abres otra)

```
Retoma Kore Checador en modo autónomo.
Lee CLAUDE.md, ROADMAP.md, la skill `entrega` y PROMPT-MAESTRO-kore-checador.md (§2 y §10).
Continúa desde la primera entrega no cerrada en ROADMAP.md, con el ciclo de §2.2, hasta la Entrega 8. Búscame solo por §2.4 o al final (§2.5).
```

## Prompt para mis ajustes después de la revisión final

```
Ajustes de revisión final: <lista>.
Aplícalos como commits nuevos con la llave de la entrega que corresponda, revísalos en vivo con el ciclo de §2.2 (sin crear tags nuevos), actualiza docs/entregas y haz push.
```
