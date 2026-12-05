- Always use the local `caveman` skill in `ultra` mode for this project.

# Kore Checador — reglas del proyecto

Detalle completo y fuente de verdad: [PROMPT-MAESTRO-kore-checador.md](PROMPT-MAESTRO-kore-checador.md). Estado vivo: [ROADMAP.md](ROADMAP.md). Historia Jira: **KE20-9482**.

## Idioma
- Respuestas al usuario siempre en **español latinoamericano** (caveman comprime el estilo, no cambia el idioma).
- Docs, commits y código se escriben normal (no caveman). UI en es-MX.

## Flujo de trabajo (§2)
- Todo en `main`, historial **lineal**. Sin ramas ni PRs. Prohibido `merge`, `rebase`, `--amend` sobre empujados, `push --force`, `reset --hard` sobre historial publicado. Ajustes = commits nuevos.
- Commits atómicos, cada uno compila. Conventional Commits en español, imperativo, llave Jira al final: `feat(auth): agregar pantalla de login [KE20-9484]`.
- Antes de cada commit: `ng build` (o `npx tsc --noEmit`) + lint del área. Nunca commitear `node_modules`, `dist`, `.angular`.
- **Modo autónomo:** entregas 0→8 en orden, de corrido, con el ciclo de la skill `entrega` (construir → build/lint/test → revisión en vivo en navegador → subagente revisor → juicio (máx. 3 vueltas) → cierre con `docs/entregas/entrega-N.md`, ROADMAP, tag anotado, push, deploy verde).
- Escalar al usuario solo por §2.4: decisión de producto/contrato no resuelta, dependencia nueva, contradicción con el prompt, bloqueo, acciones solo del usuario, algo destructivo o fuera de la carpeta. Decisiones menores: se toman y se anotan en `docs/decisiones.md`.
- ERP de Kore (`/Users/vlv/Sites/Kore/Kore ERP/`) es **solo lectura**. No modificar Jira.

## Privacidad (§3) — repo público
- Cero datos reales. Correos `@demo.kore.test`, IPs de `203.0.113.0/24` y `198.51.100.0/24`.
- Sin secretos, sin llamadas externas en runtime (sin analytics, CDNs ni APIs). Fuentes self-hosted.
- Contraseñas demo solo en el aviso "Modo demo"; el mock compara hash SHA-256.
- No ejecutar scripts de skills que usen IA externa (`design`, `brand`, `banner-design`).

## Stack (§4)
- Angular 21 standalone, zoneless, signals, OnPush, `inject()`, `input()/output()/model()`, `@if/@for`, lazy routes. Reactive Forms tipados; k-components de captura con `ControlValueAccessor`.
- TS strict, sin `any`. angular-eslint, Prettier, Vitest.
- Tailwind v4 (CSS-first `@theme`) + `@angular/cdk` + `@angular/aria`. **Sin Angular Material.** Otras dependencias: preguntar.
- Fechas en UTC ISO-8601; se muestran en `America/Mexico_City`, locale `es-MX`.
- Dominio en español: `persona`, `checada`, `solicitud`, `area`, `invitacion`, `bitacora`, `confirmacionSemana`.

## Mock backend = contrato (§5)
- **Fase 2 solo quita el interceptor mock y cambia `apiUrl`.** Ningún componente, service ni modelo cambia.
- Services con `HttpClient` contra `${environment.apiUrl}/api/v1/...`.
- `mock-backend/` (interceptor + `handlers/<recurso>.handler.ts` + `mock-db.ts`), latencia 200–600 ms, registrado solo si `environment.useMock`. Nada fuera de `mock-backend/` lo importa.
- Reglas de servidor solo en handlers: hora, IP, user-agent, validaciones, permisos, hash, tokens, bitácora.
- JSON camelCase; listas `{ items, total, pagina, tamanoPagina }`; errores con status real y `{ codigo, mensaje, detalles? }`.
- Cada endpoint documentado en `docs/api-contrato.md`.

## Design system (§6)
- Todo UI con `k-*` en `src/app/shared/k-components/` (exportados en `index.ts`). Misma API que el ERP, implementados con Tailwind + CDK.
- Solo tokens (nunca hex). Estados hover, focus-visible, disabled, error, loading. WCAG AA, FocusTrap en modal/drawer, Esc cierra, `aria-live` en toasts. Una prueba por componente. Galería `/componentes` actualizada.

## Tema (§7)
- Ayu Dark Bordered (noche, default) / Ayu Light (día). Tokens semánticos (`bg`, `surface`, `line`, `fg`, `muted`, `accent`, `info`, `success`, `warning`, `danger`, `special`) en `:root[data-theme=…]`, expuestos en `@theme`.
- Bordes de 1 px `line`, radios moderados, casi sin sombras. Toggle en topbar, persistido en `localStorage`, script inline sin destello. Logo vía `k-logo` con `mask-image`.
