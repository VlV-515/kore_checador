# Modelo de datos — Kore Checador

Entidades del dominio (§8 del prompt maestro). Los tipos TypeScript viven en `src/app/core/models/` y son
parte del contrato con el backend Go. Todas las fechas son ISO-8601 UTC.

| Entidad              | Descripción                                                                                     | Llega en  |
| -------------------- | ----------------------------------------------------------------------------------------------- | --------- |
| `Persona`            | Usuario propio del checador (rol `empleado`/`admin`, `area`, estado `invitado`/`activo`/`baja`) | Entrega 1 |
| `Area`               | Catálogo de áreas (SCM, WMS, ERP, POS…)                                                         | Entrega 1 |
| `Invitacion`         | Token de un solo uso, vigencia 72 h                                                             | Entrega 1 |
| `Checada`            | Registro append-only con hash encadenado por persona                                            | Entrega 2 |
| `Solicitud`          | Corrección propuesta por el empleado; aprobarla crea una checada con `corrigeA`                 | Entrega 3 |
| `ConfirmacionSemana` | Aceptación del empleado de una semana cerrada (lunes a domingo)                                 | Entrega 3 |
| `Bitacora`           | Auditoría de acciones (`actorId`, `accion`, `entidad`, `antes`, `despues`)                      | Entrega 1 |
| `Configuracion`      | Límite semanal, umbrales de alerta y retención (sembrada desde `configuracion.json`)            | Entrega 3 |

El detalle de campos se completa en cada entrega junto con su endpoint en `docs/api-contrato.md`.

## Checada (Entrega 2)

| Campo               | Tipo                                                     | Notas                                          |
| ------------------- | -------------------------------------------------------- | ---------------------------------------------- |
| `id`                | string                                                   |                                                |
| `personaId`         | string                                                   |                                                |
| `tipo`              | `ENTRADA` \| `INICIO_COMIDA` \| `FIN_COMIDA` \| `SALIDA` |                                                |
| `ts`                | ISO UTC                                                  | Asignada por el servidor                       |
| `ip`                | string                                                   | Del request (demo: rangos RFC 5737)            |
| `userAgent`         | string                                                   | Del request                                    |
| `origen`            | `web` \| `slack`                                         |                                                |
| `hash` / `hashPrev` | hex SHA-256                                              | Cadena por persona; génesis = 64 ceros         |
| `corrigeA`          | string?                                                  | Solo checadas creadas al aprobar una solicitud |

## Solicitud (Entrega 3)

| Campo                                          | Tipo                                     | Notas                                |
| ---------------------------------------------- | ---------------------------------------- | ------------------------------------ |
| `id`                                           | string                                   |                                      |
| `personaId`                                    | string                                   | Quien la pide                        |
| `tipo`                                         | `TipoChecada`                            | Tipo de la checada propuesta         |
| `ts`                                           | ISO UTC                                  | Fecha y hora propuestas (no futuras) |
| `motivo`                                       | string                                   | Mínimo 10 caracteres                 |
| `estado`                                       | `pendiente` \| `aprobada` \| `rechazada` |                                      |
| `creadaEn`                                     | ISO UTC                                  | Hora del servidor                    |
| `checadaId?`                                   | string                                   | Checada que se corrige (propia)      |
| `resueltaEn?` / `resueltaPor?` / `comentario?` |                                          | Al resolverla (Entrega 5)            |
| `checadaCreadaId?`                             | string                                   | Checada nueva creada al aprobar      |

## ConfirmacionSemana (Entrega 3)

| Campo            | Tipo         | Notas                               |
| ---------------- | ------------ | ----------------------------------- |
| `id`             | string       |                                     |
| `personaId`      | string       |                                     |
| `semana`         | `YYYY-MM-DD` | Lunes de la semana (hora de México) |
| `confirmadaEn`   | ISO UTC      | Hora del servidor                   |
| `minutosTotales` | number       | Foto del total al confirmar         |

## Configuracion (Entrega 3)

| Campo                      | Tipo    | Valor semilla |
| -------------------------- | ------- | ------------- |
| `limiteSemanalHoras`       | number  | 46            |
| `alertaJornadaHoras`       | number  | 12            |
| `alertaSemanaSinConfirmar` | boolean | `true`        |
| `retencionAnios`           | number  | 2             |
