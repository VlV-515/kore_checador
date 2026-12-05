# Entrega 3 — Mi registro y solicitudes · KE20-9486

## Objetivo

Mi registro: semana de lunes a domingo con horas por día, total contra el límite semanal (46 h, de la configuración),
navegación entre semanas y confirmación semanal con la hora del servidor. Solicitudes de corrección con motivo
(por día desde Mi registro o por checada desde Checar) que nunca modifican la checada original, y Mis solicitudes
con estado, comentario del rechazo, filtro y paginación. Nuevo k-component: `k-progress`.

## Commits

Rango `entrega-2..entrega-3`.

```
c3f6139 feat(registro): agregar modelos de solicitud, semana, confirmación y configuración [KE20-9486]
781ccb2 feat(mock-backend): agregar semana de registro, confirmación y solicitudes de corrección [KE20-9486]
001d87c feat(k-components): agregar k-progress [KE20-9486]
d80edff feat(registro): agregar services de semana de registro y solicitudes [KE20-9486]
ec9f9bb feat(solicitudes): agregar modal de nueva solicitud de corrección [KE20-9486]
6c80ac0 feat(registro): agregar página Mi registro con confirmación semanal [KE20-9486]
b40da8a feat(solicitudes): agregar página Mis solicitudes y enrutar el registro [KE20-9486]
028b3c6 fix(registro): no sumar horas de una jornada abierta que pasó la alerta [KE20-9486]
e880e31 fix(mock-backend): sembrar dos semanas completas además de la actual [KE20-9486]
01d8819 fix(registro): deshabilitar la confirmación no permitida y pulir textos de la semana [KE20-9486]
51d11dc fix(registro): acomodar las filas de días en pantallas angostas [KE20-9486]
8d95960 docs(componentes): agregar k-progress a la galería [KE20-9486]
726aac0 docs(api): documentar registro semanal, confirmación y solicitudes [KE20-9486]
4911ebf fix(mock-backend): contar pendientes por jornada, bloquear semanas con jornada abierta y validar solicitudes duplicadas [KE20-9486]
9f16aef fix(k-progress): no exceder aria-valuemax [KE20-9486]
2a7276b feat(k-input): agregar min y max nativos y contar errores de servidor aplicados [KE20-9486]
6d2cb94 fix(solicitudes): validar fecha futura en el cliente, fijar el tipo al corregir una checada y avisar errores sin campo [KE20-9486]
8336272 fix(registro): cancelar la semana anterior al navegar, no mostrar datos ajenos y avisar días sin salida al confirmar [KE20-9486]
1561581 fix(solicitudes): cancelar consultas viejas y paginar Mis solicitudes [KE20-9486]
920c80a feat(checar): solicitar corrección desde el detalle de la checada [KE20-9486]
6b03a59 docs(api): documentar jornada abierta, pendientes por jornada y validaciones de solicitudes [KE20-9486]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)                            | Resultado | Observado                                                                                                                                                                                                                        |
| --- | ------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Navegar a la semana anterior          | ✅        | `?semana=2026-11-23`; 7 días con entrada–salida, comida y horas; total y barra contra 46 h.                                                                                                                                      |
| 2   | Confirmarla                           | ✅        | Modal con el total; toast "Semana confirmada"; insignia "Confirmada el 04 dic 2026, 22:58".                                                                                                                                      |
| 3   | Intentar confirmar la semana en curso | ✅        | "Semana en curso · Podrás confirmarla cuando termine el domingo"; botón deshabilitado (el servidor responde 409 `SEMANA_EN_CURSO`).                                                                                              |
| 4   | Solicitud sin y con motivo            | ✅        | Vacía: errores por campo; "corto": "Mínimo 10 caracteres"; con motivo: toast "Solicitud enviada" y "1 solicitud pendiente". Vuelta 2: desde el detalle de una checada en Checar, tipo fijo; hora futura rechazada en el cliente. |
| 5   | Semana con pendientes                 | ✅        | Hace dos semanas (empleada demo): "Tienes 1 solicitud pendiente en esta semana…", botón deshabilitado.                                                                                                                           |
| —   | Jornada abierta olvidada              | ✅        | Antes inflaba la semana a 61 h; ahora "Abierta sin salida" y no suma (ADR-023).                                                                                                                                                  |
| —   | Móvil y dos temas                     | ✅        | 375 px día y noche: el día pasa a su propia línea; "Dom 29 de nov" ya no se parte.                                                                                                                                               |
| —   | Consola                               | ✅        | Sin errores.                                                                                                                                                                                                                     |

## Segunda opinión (subagente)

16 hallazgos (0 altos, 6 medios, 10 bajos), todos atendidos en una vuelta:

| #   | Hallazgo                                                      | Resolución                                                                                              |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | Al cambiar de semana se veían (y usaban) datos de la anterior | Corregido: solo se muestran datos cuya `semana` coincide; skeleton mientras carga.                      |
| 2   | Respuestas/errores tardíos sin cancelar                       | Corregido: `switchMap` + `takeUntilDestroyed` en Mi registro y Mis solicitudes + prueba de cancelación. |
| 3   | Pendientes contados por la `ts` y no por la jornada           | Corregido: `lunesAfectado` (regla de la ENTRADA, o la checada corregida) + prueba del turno de domingo. |
| 4   | Confirmar con una jornada abierta                             | Corregido: 409 `JORNADA_ABIERTA`; aviso en el modal si hay días sin salida.                             |
| 5   | Una jornada incompleta sumaba horas parciales                 | Corregido: queda en 0 (como la vencida) + prueba con comida.                                            |
| 6   | Faltaban reglas al crear solicitudes                          | Corregido: 409 `SOLICITUD_DUPLICADA`, mismo tipo, checada vigente, límite de retención + pruebas.       |
| 7   | `confirmadaEn`/`resueltaEn` futuras en la semilla             | Corregido: topadas a "ahora".                                                                           |
| 8   | `estado` inválido ignorado                                    | Corregido: 422 `VALIDACION`.                                                                            |
| 9   | Contrato decía "Entrega 5" para aprobar                       | Corregido: Entrega 6.                                                                                   |
| 10  | "Hoy" y la semana actual fijos al construir                   | Corregido: se recalculan al cargar, navegar y abrir el modal.                                           |
| 11  | Rango dependía del largo de la abreviatura del mes            | Corregido: `fechaCortaClave` con `Intl`.                                                                |
| 12  | Fecha futura solo validada por el servidor                    | Corregido: `max` en el input y validador de grupo.                                                      |
| 13  | Errores sin campo no se mostraban                             | Corregido: toast con el mensaje del servidor.                                                           |
| 14  | `checadaId` sin uso en la UI                                  | Corregido: "Solicitar corrección" en el detalle de Checar (ADR-025).                                    |
| 15  | `aria-valuenow` > `aria-valuemax`                             | Corregido: topado; el valor real va en `aria-valuetext`.                                                |
| 16  | Pruebas faltantes                                             | Agregadas: carrera, cruce de domingo, incompleta, filtros, bitácora, paginación.                        |

Juicio: resuelto en una vuelta; la vuelta 2 en vivo no encontró regresiones. Auto-aprobada.

## Decisiones propias

ADR-021 a ADR-025 en `docs/decisiones.md`; ADR-020 actualizado (semilla de dos semanas completas).

## Pendientes

- Aprobar o rechazar solicitudes (y crear la checada con `corrigeA`) llega en la Entrega 6.
- Los días con solicitud pendiente no llevan insignia propia en Mi registro (solo el conteo de la semana).
