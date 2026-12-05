# Kore Checador

> **EN:** Open-source remote time clock to comply with Mexico's electronic work-hours record (LFT art. 132 fr. XXXIV,
> mandatory from 2027). Built with Angular 21 + Tailwind v4. It is a 100 % front-end demo: a mock backend in the browser
> answers the API and doubles as the contract for the real server. Try it live, fork it, adapt it to your company.

**Checador remoto open source para cumplir el registro electrónico de jornada en México.**

[![Deploy a GitHub Pages](https://github.com/VlV-515/kore_checador/actions/workflows/deploy.yml/badge.svg)](https://github.com/VlV-515/kore_checador/actions/workflows/deploy.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-E6B450)](LICENSE)
![Angular 21](https://img.shields.io/badge/Angular-21-F07178)
![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-59C2FF)
![100 % front · sin backend](https://img.shields.io/badge/100%25%20front-sin%20backend-AAD94C)

### [▶ Ver demo en vivo](https://vlv-515.github.io/kore_checador/)

¿Lo vas a presentar? Lee el [documento ejecutivo](docs/documento-ejecutivo.md) (qué es, por qué, seguridad, Slack y
correos) y sigue el [guion de 10 minutos](docs/guion-presentacion.md).

| Rol            | Correo                    | Qué ve                                                              |
| -------------- | ------------------------- | ------------------------------------------------------------------- |
| Administración | `admin@demo.kore.test`    | Tablero, personas, solicitudes, registros, bitácora y configuración |
| Empleado       | `empleado@demo.kore.test` | Checar, mi registro (con confirmación semanal) y mis solicitudes    |

Las contraseñas aparecen en el aviso **Modo demo** de la pantalla de login. Ya dentro, la barra **Demo** (abajo a la
izquierda) cambia de usuario, simula los correos (invitación y contraseña) y el comando `/checar` de Slack, altera una checada o
reinicia todo.
Los datos son ficticios y viven en tu pestaña: recargar la página los reinicia.

<p align="center">
  <img src="docs/img/checar-noche.png" alt="Pantalla Checar en tema noche: reloj con la hora del servidor, botones Iniciar comida y Registrar salida, horas del día y timeline" width="800">
</p>

## Capturas

| Noche                                                                    | Día                                                                  |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| ![Checar, tema noche](docs/img/checar-noche.png)                         | ![Checar, tema día](docs/img/checar-dia.png)                         |
| ![Tablero de administración, tema noche](docs/img/tablero-noche.png)     | ![Tablero de administración, tema día](docs/img/tablero-dia.png)     |
| ![Mi registro semanal, tema noche](docs/img/mi-registro-noche.png)       | ![Mi registro semanal, tema día](docs/img/mi-registro-dia.png)       |
| ![Simulación de Slack con /checar, tema noche](docs/img/slack-noche.png) | ![Simulación de Slack con /checar, tema día](docs/img/slack-dia.png) |

## Por qué existe

La reforma a la Ley Federal del Trabajo (art. 132 fr. XXXIV) obliga, desde 2027, a llevar un **registro electrónico
de la jornada** que la autoridad pueda consultar. Los equipos remotos y con horario flexible no tienen reloj en la
pared: necesitan checar desde el navegador o desde Slack, con un registro que nadie pueda maquillar después.

Kore Checador resuelve eso: cada checada lleva la hora del servidor y un hash encadenado; las correcciones se piden
con motivo y quedan auditadas sin tocar el original; la persona confirma su semana y administración ve todo en vivo.

## Features

- ⏱️ **Checada con hash encadenado** (SHA-256 por persona): hora, IP y user-agent los pone el servidor.
- ✅ **Confirmación semanal** de horas por la propia persona, contra el límite configurable (46 h por defecto).
- 📝 **Correcciones auditadas**: la solicitud nunca modifica la checada original; aprobar crea una nueva encadenada.
- 📊 **Tablero en vivo**: quién está en jornada, en comida o fuera; KPIs y alertas con link al detalle.
- 📤 **Export CSV (Excel) y PDF** de registros por persona y periodo, con correcciones marcadas.
- 🔒 **Bitácora de solo agregar** con **verificación de integridad** que señala la primera checada rota.
- ✉️ **Invitaciones** con aviso de privacidad y acuerdo de registro; bajas que conservan los registros.
- 🌗 **Tema Ayu día/noche** con contraste WCAG AA, mobile-first y usable solo con teclado.
- 💬 **Checar desde Slack (simulado)**: `/checar entrada|comida|salida|estado` como lo hará la app de Slack de la
  Fase 2; la app no tiene chat propio.

## Cómo funciona

```mermaid
flowchart LR
  C[Componente] --> S[Service]
  S --> H[HttpClient<br/>/api/v1/...]
  H -->|Fase 1| I[Interceptor mock]
  I <--> DB[(mock-db<br/>en memoria)]
  H -.->|Fase 2| B[Backend real<br/>Go + Postgres]
```

Los componentes nunca saben que hay un mock: los services llaman a `${environment.apiUrl}/api/v1/...` con
`HttpClient`. En esta fase un interceptor (`src/app/mock-backend/`) responde esas peticiones con las **mismas reglas
que tendrá el servidor**: hora del servidor, validaciones, permisos por rol, hash encadenado, tokens y bitácora.
Por eso el mock **es el contrato**: cada endpoint, payload y error está en [`docs/api-contrato.md`](docs/api-contrato.md)
y la Fase 2 solo quita el interceptor y cambia `apiUrl`. Ningún componente, service ni modelo cambia.

## Inicio rápido

Requisitos: **Node 22** (`.nvmrc`).

```bash
npm ci
npm start                                   # http://localhost:4200
npm test                                    # Vitest
npm run lint
npx ng build --base-href /kore_checador/    # build para GitHub Pages
```

El workflow [`deploy.yml`](.github/workflows/deploy.yml) publica en GitHub Pages con cada push a `main`.

## Haz tu fork

1. **Marca:** reemplaza el logo y el favicon siguiendo [src/assets/brand/README.md](src/assets/brand/README.md)
   (la marca Kore no entra en la licencia MIT).
2. **Colores:** los tokens semánticos (`bg`, `surface`, `fg`, `accent`, …) viven en `src/styles.css` bajo
   `:root[data-theme=…]`; cambia ahí la paleta y todo el design system la toma.
3. **Tu empresa:** áreas, personas y checadas de ejemplo salen de `src/app/mock-backend/semilla*.ts`; el límite
   semanal y la alerta de jornada se cambian en **Configuración** (o en la semilla).
4. **Tu backend:** implementa [`docs/api-contrato.md`](docs/api-contrato.md) (y
   [`docs/modelo-datos.md`](docs/modelo-datos.md)), pon `useMock: false` y tu `apiUrl` en `src/environments/` y
   borra `src/app/mock-backend/`. Pon `demo: false` para quitar la barra de demo.

## Stack y estructura

- **Angular 21**: standalone, zoneless, signals, `OnPush`, `inject()`, Reactive Forms tipados, rutas lazy.
- **Tailwind CSS v4** (tokens CSS-first con `@theme`) + **Angular CDK** + **Angular Aria**. Sin Angular Material.
- **Vitest**, angular-eslint y Prettier. TypeScript estricto, sin `any`.
- Fechas en UTC ISO-8601; se muestran en `America/Mexico_City` con locale `es-MX`.

```
src/app/
  core/          modelos, services (HttpClient → /api/v1), auth, utilidades de fecha y horas
  mock-backend/  backend simulado: interceptor, handlers por recurso, semilla ← se elimina en la Fase 2
  shared/        design system k-* y presentación compartida
  layout/        shell por rol, layout público y toggle de tema
  features/      pantallas por feature (lazy): auth, empleado, admin, demo, componentes
docs/            contrato de la API, modelo de datos, decisiones (ADR), entregas y guion de presentación
```

### Design system

Toda la UI usa componentes `k-*` (`src/app/shared/k-components/`): botones, inputs y selects con
`ControlValueAccessor`, tabla, paginación, modal y drawer con foco atrapado, menú, toasts con `aria-live`, badges,
stats, timeline y más. Solo tokens de color, estados hover/focus/disabled/error/loading y una prueba por componente.
Míralos todos en la galería [`/componentes`](https://vlv-515.github.io/kore_checador/componentes).

### Roadmap

La **Fase 1** (este repo, entregas 0 a 8) está completa: ver [ROADMAP.md](ROADMAP.md) y [docs/entregas/](docs/entregas/).

| Entrega                       | Qué agrega                                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 0 · Base                      | Design system `k-*` con tema Ayu día/noche, galería `/componentes`, backend simulado, deploy a Pages                               |
| 1 · Autenticación y shell     | Login demo, activación por invitación (aviso de privacidad + acuerdo), recuperación de contraseña, correo simulado, layout por rol |
| 2 · Checar                    | Home mobile-first: reloj del servidor, acción válida, horas sin comida, timeline y detalle con hash encadenado                     |
| 3 · Mi registro y solicitudes | Semana con horas contra el límite, confirmación semanal y solicitudes de corrección con motivo                                     |
| 4 · Tablero admin             | Estado actual del equipo, KPIs, alertas con link, filtro por área y actualización automática                                       |
| 5 · Personas y áreas          | Búsqueda, filtros y paginación; invitaciones; cambio de rol o área; bajas que conservan registros; catálogo de áreas               |
| 6 · Solicitudes y registros   | Aprobar (checada nueva encadenada) o rechazar con comentario; registros por periodo; export CSV y PDF                              |
| 7 · Bitácora y configuración  | Bitácora filtrable, verificación de integridad de la cadena, configuración validada que recalcula alertas                          |
| 8 · Demo final                | Simulación de Slack con `/checar`, barra de demo (cambiar usuario, reset, correo, alterar checada), README y guion                 |

**Fase 2:** backend en Go + Postgres que implementa el contrato, correos reales y app de Slack real.

## Aviso legal

No es asesoría legal; valida con tu área jurídica y con las disposiciones de la STPS.

## Licencia y créditos

[MIT](LICENSE) © 2026 VlV-515. El logo y la marca Kore **no** están incluidos en la licencia
(ver [src/assets/brand/README.md](src/assets/brand/README.md)).

Paleta [Ayu](https://github.com/ayu-theme/ayu-colors) (MIT). Íconos SVG propios del proyecto, sin fuentes ni CDN.
