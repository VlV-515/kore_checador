# Entrega 4 — Tablero admin · KE20-9487

## Objetivo

Tablero del admin: quién está en jornada, en comida o fuera ahora (y quién dejó una jornada sin salida), KPIs del día y
de la semana, alertas con link al detalle de la persona, filtro por área, skeletons y estados vacíos, y actualización
sin recargar. Backend simulado con `GET /areas` y `GET /tablero`, calculados con las mismas reglas que Checar y Mi
registro.

## Commits

Rango `entrega-3..entrega-4`.

```
27b47d2 feat(tablero): agregar modelo del tablero admin [KE20-9487]
cf9f51d feat(mock-backend): agregar catálogo de áreas y tablero con estado, KPIs y alertas [KE20-9487]
17c0550 feat(tablero): agregar services de áreas y tablero [KE20-9487]
303ef6a feat(tablero): agregar tablero admin con estado actual, KPIs, alertas y filtro por área [KE20-9487]
7ebf2de fix(tablero): mostrar "Todas las áreas", reacomodar alertas y apilar indicadores en móvil [KE20-9487]
a9dd977 docs(api): documentar áreas y tablero admin [KE20-9487]
ec1c370 fix(mock-backend): separar jornadas sin salida, contar turnos en curso como asistencia y fijar la regla de confirmación [KE20-9487]
7090668 fix(tablero): recuperar un área inválida, aislar errores por área, mejorar accesibilidad y cerrar el detalle con el historial [KE20-9487]
c160af9 docs(api): precisar KPIs, asistencia y refresco del tablero [KE20-9487]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)         | Resultado | Observado                                                                                                                                                                                                                                     |
| --- | ------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Ver el tablero     | ✅        | 3 tarjetas de "ahora", 4 KPIs (asistencia, horas hoy, horas de la semana, sobre el límite), alertas y 22 personas activas con estado, área y horas. Vuelta 1: el select no mostraba "Todas las áreas" y las alertas se apretaban (corregido). |
| 2   | Filtrar por área   | ✅        | ERP: 5 personas; KPIs y alertas del área; `?area=a-erp` en la URL.                                                                                                                                                                            |
| 3   | Checar y volver    | ✅        | Entrada desde Checar → al volver "En jornada" pasa de 2 a 3 y la asistencia de 19 a 20, sin recargar.                                                                                                                                         |
| 4   | Clic en una alerta | ✅        | Abre el detalle (`?persona=p-022`) con estado, horas, barra contra el límite y alertas; Esc cierra, regresa en el historial y devuelve el foco.                                                                                               |
| 5   | Área vacía         | ✅        | Mercadotecnia: KPIs en 0, "Sin alertas por ahora" y "No hay personas activas en esta área".                                                                                                                                                   |
| —   | Área inválida      | ✅        | `?area=a-nada` → toast "Área no encontrada" y vuelve a todas.                                                                                                                                                                                 |
| —   | Móvil y dos temas  | ✅        | 375 px: las tarjetas de "ahora" se encimaban (apiladas); noche y día legibles.                                                                                                                                                                |
| —   | Consola            | ✅        | Sin errores.                                                                                                                                                                                                                                  |

## Segunda opinión (subagente)

19 hallazgos (1 alto, 7 medios, 11 bajos), atendidos en una vuelta:

| #     | Hallazgo                                                  | Resolución                                                                                                                                                       |
| ----- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | La prueba de `SOBRE_LIMITE` dependía del día de la semana | Corregido: la prueba baja el límite en la configuración y valida conteo, alertas y orden.                                                                        |
| 2     | `?area=` inválida dejaba el error para siempre            | Corregido: con 422 vuelve a todas las áreas con un toast + prueba.                                                                                               |
| 3     | El error de un área se mostraba al cambiar a otra         | Corregido: el error se guarda por área.                                                                                                                          |
| 4     | `aria-live` se anunciaba en cada sondeo                   | Corregido: quitado.                                                                                                                                              |
| 5     | `aria-label` de la fila ocultaba estado y horas           | Corregido: sin `aria-label`; la insignia dice "Sin salida" (no solo color).                                                                                      |
| 6     | La UI dependía de que el servidor repitiera `areaId`      | Corregido: se guarda el área pedida; el contrato fija `areaId` siempre presente.                                                                                 |
| 7     | "En jornada" contaba jornadas olvidadas                   | Corregido: KPI `jornadasSinSalida` aparte (ADR-026).                                                                                                             |
| 8     | Horas de hoy distintas a Checar en turnos nocturnos       | Decidido: regla de Mi registro (día de la ENTRADA), rotulada en la UI y en el contrato; el turno en curso cuenta como asistencia.                                |
| 9     | "Atrás" muerto tras cerrar el detalle                     | Corregido: se cierra regresando en el historial si se abrió desde la pantalla.                                                                                   |
| 10    | Detalle vacío al abrir por enlace mientras carga          | Corregido: skeleton y mensaje de error.                                                                                                                          |
| 11    | Foco perdido si la alerta desaparece                      | Corregido: vuelve al título del tablero.                                                                                                                         |
| 12    | Áreas inactivas en el filtro                              | Corregido: solo activas (el catálogo las incluye, documentado).                                                                                                  |
| 13    | Falla de áreas silenciosa                                 | Corregido: aviso bajo el filtro.                                                                                                                                 |
| 14    | "desde" no era el inicio de la jornada                    | Corregido: "última checada HH:MM".                                                                                                                               |
| 15    | Regla de "activa desde antes" ambigua                     | Corregido: activa antes del lunes de la semana anterior; documentado.                                                                                            |
| 16    | Skeletons anunciados cuatro veces                         | Corregido: `aria-hidden`.                                                                                                                                        |
| 17    | Refresco entre pestañas en el demo                        | Documentado en ADR-026 (base en memoria por pestaña).                                                                                                            |
| 18–19 | Pruebas faltantes                                         | Agregadas: error inicial y reintento, área inválida, `visibilitychange`, detalle por query param, orden de alertas, aviso de confirmación apagado, 401 de áreas. |

Juicio: resuelto en una vuelta; la vuelta 2 en vivo no encontró regresiones. Auto-aprobada.

## Decisiones propias

ADR-026 y ADR-027 en `docs/decisiones.md`.

## Pendientes

- El detalle de la persona enlazará a Registros cuando existan (Entrega 6).
- "Sobre el límite" depende de las horas reales: con la semilla, el caso aparece hacia el viernes (o bajando el límite en
  Configuración, Entrega 7).
