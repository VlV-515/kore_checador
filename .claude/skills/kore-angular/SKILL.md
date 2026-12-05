---
name: kore-angular
description: Convenciones Angular de Kore Checador y receta para crear una feature completa (ruta lazy, modelo, service, página y prueba). Úsala antes de escribir cualquier componente, service, ruta o modelo en este proyecto.
---

# kore-angular — convenciones del proyecto

Para la guía general de Angular (signals, forms, DI, routing, testing, Aria) consulta la skill
`angular-developer` y sus `references/`. Aquí solo va lo propio de Kore Checador (§4 y §9 del prompt maestro).

## Reglas

- Angular 21 standalone y **zoneless** (sin `zone.js`). Todo componente con `ChangeDetectionStrategy.OnPush` (lo exige ESLint).
- Estado con `signal`/`computed`; `effect` solo para sincronizar con el exterior (DOM, storage). `resource`/`httpResource` cuando simplifique.
- `inject()` en lugar de constructor. `input()`, `output()`, `model()`. Control flow `@if/@for/@switch`. `@defer` para lo pesado.
- Formularios: Reactive Forms **tipados** (`FormBuilder.nonNullable`). Los controles de captura son `k-*` con `ControlValueAccessor`.
- TS `strict`, **sin `any`** (usa `unknown` y estrecha). Prettier (`npm run format`) y `ng lint` limpios.
- Dominio en español (`persona`, `checada`, `solicitud`, `area`, `invitacion`, `bitacora`, `confirmacionSemana`); inglés solo donde Angular lo impone (`ngOnInit`, `canActivate`…).
- Fechas: se guardan en UTC ISO-8601; se muestran con `core/utils/fechas-mx.ts` (`America/Mexico_City`, `es-MX`). Nunca `new Date().toLocaleString()` suelto en un componente.
- Los services **solo** hablan con `${API_URL}/api/v1/...` vía `HttpClient`. Nunca importan nada de `mock-backend/`.
- UI solo con `k-*` (skill `k-components`) y clases Tailwind con tokens (`bg-surface`, `text-muted`, `border-line`…). Nunca hex.

## Estructura

```
src/app/core/{auth,http,models,services,utils}
src/app/shared/{k-components,pipes,directives}
src/app/layout/{shell,public-layout}
src/app/features/<feature>/<pantalla>/
src/app/mock-backend/   ← solo lo toca la skill mock-backend
```

Nombres de archivo: componentes con el estilo del CLI v21 (`login.ts`, `login.html`, clase `Login`);
services, guards e interceptores con sufijo explícito (`auth.service.ts`, `auth.guard.ts`, `token.interceptor.ts`).

## Receta: nueva feature

1. **Modelo** en `core/models/<recurso>.ts` (interfaces, tipos literales). Reexporta desde `core/models/index.ts`.
2. **Contrato** primero: agrega o ajusta el endpoint con la skill `mock-backend` (handler + `docs/api-contrato.md`).
3. **Service** en `core/services/<recurso>.service.ts`: `providedIn: 'root'`, `HttpClient`, URL con `inject(API_URL)`. Devuelve `Observable` tipado o expone `httpResource`.
4. **Página**: `npx ng generate component features/<feature>/<pantalla>` y ajústala (OnPush, `k-*`, estados carga/vacío/error con `k-skeleton` y `k-empty-state`).
5. **Ruta lazy** en `app.routes.ts` (o `features/<feature>/<feature>.routes.ts`) con `loadComponent`, `title` y guards (`authGuard`, `roleGuard('admin')`).
6. **Prueba** Vitest junto al archivo (`*.spec.ts`): al menos que crea y un caso de comportamiento. Mockea HTTP con `provideHttpClientTesting`.
7. `npx ng build`, `npx ng lint`, `npx ng test --watch=false`. Commit atómico con llave Jira.
8. Actualiza el README (sección Features) si la feature es visible.
