# Modelo de datos — Kore Checador

Entidades del dominio (§8 del prompt maestro). Los tipos TypeScript viven en `src/app/core/models/` y son
parte del contrato con el backend Go. Todas las fechas son ISO-8601 UTC.

| Entidad | Descripción | Llega en |
|---|---|---|
| `Persona` | Usuario propio del checador (rol `empleado`/`admin`, `area`, estado `invitado`/`activo`/`baja`) | Entrega 1 |
| `Area` | Catálogo de áreas (SCM, WMS, ERP, POS…) | Entrega 1 |
| `Invitacion` | Token de un solo uso, vigencia 72 h | Entrega 1 |
| `Checada` | Registro append-only con hash encadenado por persona | Entrega 2 |
| `Solicitud` | Corrección propuesta por el empleado; aprobarla crea una checada con `corrigeA` | Entrega 3 |
| `ConfirmacionSemana` | Aceptación del empleado de una semana cerrada (lunes a domingo) | Entrega 3 |
| `Bitacora` | Auditoría de acciones (`actorId`, `accion`, `entidad`, `antes`, `despues`) | Entrega 1 |
| `Configuracion` | Límite semanal, umbrales de alerta y retención | Entrega 4 |

El detalle de campos se completa en cada entrega junto con su endpoint en `docs/api-contrato.md`.

## Checada (Entrega 2)

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | |
| `personaId` | string | |
| `tipo` | `ENTRADA` \| `INICIO_COMIDA` \| `FIN_COMIDA` \| `SALIDA` | |
| `ts` | ISO UTC | Asignada por el servidor |
| `ip` | string | Del request (demo: rangos RFC 5737) |
| `userAgent` | string | Del request |
| `origen` | `web` \| `slack` | |
| `hash` / `hashPrev` | hex SHA-256 | Cadena por persona; génesis = 64 ceros |
| `corrigeA` | string? | Solo checadas creadas al aprobar una solicitud |
