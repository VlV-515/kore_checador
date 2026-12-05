# Kore Checador

> **EN:** Open-source remote time clock (Angular 21 + Tailwind v4) to comply with Mexico's electronic work-hours
> record (LFT art. 132 fr. XXXIV, mandatory from 2027). 100 % front-end demo with a mock backend that doubles as the API contract.

Checador remoto open source para cumplir el **registro electrónico de jornada** en México.

[![Deploy a GitHub Pages](https://github.com/VlV-515/kore_checador/actions/workflows/deploy.yml/badge.svg)](https://github.com/VlV-515/kore_checador/actions/workflows/deploy.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-E6B450)](LICENSE)
![Angular 21](https://img.shields.io/badge/Angular-21-F07178)
![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-59C2FF)
![100 % front](https://img.shields.io/badge/100%25%20front-sin%20backend-AAD94C)

**▶ Demo en vivo:** https://vlv-515.github.io/kore_checador/

## Qué es

Un demo funcional de checador para equipos **remotos y con horario flexible**: cada persona registra entrada,
comida y salida desde el navegador; el registro es inalterable (hash encadenado) y el equipo de administración
ve el tablero, las correcciones y la bitácora. En esta fase todo corre en el navegador: un **backend simulado**
responde la API con las mismas reglas que tendrá el servidor real.

## Estado

En construcción por entregas (ver [ROADMAP.md](ROADMAP.md)).

| Entrega                       | Qué agrega                                                                                                                                                                                                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 · Base                      | Design system `k-*` con tema Ayu día/noche, galería [`/componentes`](https://vlv-515.github.io/kore_checador/componentes), backend simulado con `GET /api/v1/salud`, deploy a Pages                                                                                         |
| 1 · Autenticación y shell     | Login con usuarios demo, activación por invitación (aviso de privacidad + acuerdo de registro de jornada), recuperación de contraseña, bandeja de correo simulada, layout por rol (empleado / administración)                                                               |
| 2 · Checar                    | Home del empleado mobile-first: reloj con la hora del servidor, botón con la acción válida, horas del día sin la comida, timeline y detalle de cada checada con su hash encadenado (SHA-256)                                                                                |
| 3 · Mi registro y solicitudes | Semana de lunes a domingo con horas por día, total contra el límite de 46 h y confirmación semanal; solicitudes de corrección con motivo que nunca modifican la checada original                                                                                            |
| 4 · Tablero admin             | Quién está en jornada, en comida o fuera ahora; KPIs del día y de la semana; alertas (jornada sin salida, límite semanal, solicitudes, semana sin confirmar) con link al detalle; filtro por área; se actualiza solo                                                        |
| 5 · Personas y áreas          | Lista de personas con búsqueda, filtros, orden y paginación; invitar, reenviar o cancelar invitaciones; cambiar rol o área; bajas que conservan los registros; catálogo de áreas; todo queda en la bitácora                                                                 |
| 6 · Solicitudes y registros   | Revisar solicitudes con la checada original a la vista y aprobar (crea una checada nueva encadenada) o rechazar con comentario; registros por persona y periodo con correcciones marcadas; export CSV (Excel) y PDF                                                         |
| 7 · Bitácora y configuración  | Bitácora de solo agregar con filtros por persona, entidad y fechas; "Verificar integridad" recalcula la cadena de hashes y señala la primera checada rota; configuración validada (límite semanal 1–48 h) que recalcula las alertas; barra de demo para alterar una checada |

## Stack

- **Angular 21**: standalone, zoneless, signals, `OnPush`, Reactive Forms tipados, rutas lazy.
- **Tailwind CSS v4** (tokens CSS-first) + **Angular CDK** + **Angular Aria**. Sin Angular Material.
- **Vitest**, angular-eslint y Prettier.
- Tema **Ayu** (Dark Bordered / Light) con contraste WCAG AA.

## Cómo correrlo

Requisitos: Node 22 (`.nvmrc`).

```bash
npm ci
npm start            # http://localhost:4200
npm test             # Vitest
npm run lint
npx ng build --base-href /kore_checador/   # build para GitHub Pages
```

## Estructura

```
src/app/
  core/          modelos, services (HttpClient → /api/v1), utilidades de fecha
  mock-backend/  backend simulado (interceptor + handlers) ← se elimina en la Fase 2
  shared/        design system k-*
  layout/        layouts y toggle de tema
  features/      pantallas por feature (lazy)
docs/            contrato de la API, modelo de datos, decisiones y entregas
```

## Licencia

[MIT](LICENSE) © 2026 VlV-515. El logo y la marca Kore **no** están incluidos en la licencia
(ver [src/assets/brand/README.md](src/assets/brand/README.md)). Paleta [Ayu](https://github.com/ayu-theme/ayu-colors) (MIT).
