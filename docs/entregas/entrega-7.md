# Entrega 7 — Bitácora y configuración · KE20-9490

## Objetivo

Bitácora de solo agregar con filtros por persona, entidad y periodo (hora de México), detalle legible de cada cambio
(`campo: antes → después`) y paginación; la semilla trae la bitácora que habrían escrito los handlers. "Verificar
integridad" recalcula la cadena SHA-256 de cada persona y reporta OK o la primera checada rota (posición y motivo),
con enlace a los registros de ese día; la verificación queda en la bitácora. Configuración validada (límite semanal
1–48 h, alerta de jornada 1–24 h, retención 2–10 años) que recalcula las alertas al guardar. Barra de demo con
"Correo demo" y "Alterar checada" (mueve 7 min una checada sin recalcular su hash).

## Commits

Rango `entrega-6..entrega-7`.

```
4dc7d04 feat(bitacora): agregar modelos de bitácora, verificación de integridad y rangos de configuración [KE20-9490]
de841fc feat(mock-backend): agregar bitácora con filtros, verificación de la cadena, configuración validada y semilla de bitácora [KE20-9490]
2fc1426 feat(bitacora): agregar servicios de bitácora, configuración y alteración de demo [KE20-9490]
de25b23 feat(configuracion): agregar pantalla de configuración con validación de rangos [KE20-9490]
c70a1fd feat(bitacora): agregar bitácora con filtros y botón para verificar integridad [KE20-9490]
8d87256 feat(demo): agregar barra de demo con correo simulado y alterar una checada [KE20-9490]
53e8581 feat(rutas): conectar bitácora y configuración y quitar la página en construcción [KE20-9490]
4fd051a fix(bitacora): mostrar etiquetas legibles en el detalle y ajustar la tabla y filtros a 375 px [KE20-9490]
2116f96 docs(bitacora): documentar bitácora, verificación, configuración, endpoint de demo y decisiones [KE20-9490]
921c780 fix(mock-backend): alinear la semilla de bitácora con los handlers, limitar las rutas de demo a environment.demo y probar bordes de la verificación [KE20-9490]
710b64f fix(bitacora): ligar los datos a la página, ignorar actores desconocidos y mostrar el detalle en móvil [KE20-9490]
66e7513 fix(configuracion): bloquear el formulario mientras guarda y cubrir descartar, sin cambios y error de carga [KE20-9490]
8d7c8a8 test(demo): verificar que la barra de demo solo existe con environment.demo [KE20-9490]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)                      | Resultado | Observado                                                                                                                                                                                                  |
| --- | ------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Filtrar por usuario             | ✅        | `?actor=p-003`: solo entradas de Ana Lucía Torres Vega, de la más reciente a la más antigua. Vuelta 1: el detalle mostraba enums ("Tipo: SALIDA"); corregido a etiquetas ("Tipo: Salida", "Origen: Web").  |
| 2   | Verificar integridad            | ✅        | "Cadena íntegra · Se recalcularon 1163 checadas de 22 personas"; el foco pasa al resultado y aparece la entrada "Integridad verificada" en la bitácora.                                                    |
| 3   | Alterar una checada y verificar | ✅        | Toast "Checada alterada en la base" (Ana Lucía, 26 nov 09:15 → 09:22); al verificar: "Una cadena rota · Checada 25 de su cadena: sus datos no corresponden a su hash", con enlace a sus registros del día. |
| 4   | Cambiar el límite a 40          | ✅        | Toast "Configuración guardada"; bitácora filtrada por Configuración: "Límite semanal: 46 h → 40 h"; el tablero muestra "límite 40 h" en las alertas (7).                                                   |
| 5   | Capturar 60                     | ✅        | "El valor máximo es 48" en el campo y no se llama a la API (el servidor también responde 422).                                                                                                             |
| —   | 375 px                          | ✅        | Vuelta 1: la acción quedaba fuera de la vista y los filtros ocupaban la pantalla. Corregido: "Quién" se muestra dentro de la acción en móvil y los filtros van en dos columnas. Sin desbordamiento.        |
| —   | Día y noche                     | ✅        | Resultado de verificación (éxito y error), badges y formulario legibles en los dos temas.                                                                                                                  |
| —   | Consola                         | ✅        | Sin errores.                                                                                                                                                                                               |
| —   | Vuelta 2                        | ✅        | A 375 px el detalle (antes → después) aparece bajo la acción; `?actor=` desconocido muestra todas las entradas en lugar de un error; consola limpia.                                                       |

Nota: la base simulada vive en memoria por pestaña; recargar la página la reinicia (los cambios se revisaron
navegando dentro de la app).

## Segunda opinión (subagente)

| #   | Hallazgo                                                                        | Resolución                                                                                                       |
| --- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Prueba del filtro "hoy" usaba la fecha UTC (fallaba de 18:00 a 24:00 en México) | Corregido con `diaClaveMx`.                                                                                      |
| 2   | Si fallaba otra página se mostraban los datos de la anterior                    | Corregido: la respuesta se liga a filtro + página.                                                               |
| 3   | `?actor=` desconocido dejaba la pantalla en error permanente                    | Corregido: se ignora si no está en el catálogo + prueba. Catálogo de 100: pendiente compartido con la Entrega 6. |
| 4   | Faltaban casos de la verificación                                               | Agregados: motivo `enlace`, dos alteraciones en la misma cadena (solo la primera) y varias personas.             |
| 5   | El detalle no se veía a 375 px                                                  | Corregido: se muestra bajo la acción en móvil.                                                                   |
| 6   | Sin prueba de bordes de zona del periodo                                        | Agregada (05:59Z y 06:00Z).                                                                                      |
| 7   | `verificar()` sin `takeUntilDestroyed`                                          | Corregido.                                                                                                       |
| 8   | El formulario seguía editable al guardar                                        | Corregido: se deshabilita mientras guarda.                                                                       |
| 9   | `persona.baja` con formato distinto en semilla y handler                        | Corregido: los dos guardan `{ estado, bajaEn }`.                                                                 |
| 10  | Invitaciones fantasma (`inv-s-…`) en la semilla                                 | Corregido: `entidadId: null` para las personas sembradas como activas.                                           |
| 11  | `/demo/*` existía aunque `demo` fuera falso; 409 sin documentar                 | Corregido: rutas de demo solo con `environment.demo`; 409 `SIN_CHECADAS` documentado.                            |
| 12  | Faltaban pruebas de configuración                                               | Agregadas: descartar, guardar sin cambios y error de carga.                                                      |
| 13  | Sin prueba de "la barra solo existe con `environment.demo`"                     | Agregada en `App`.                                                                                               |

Juicio: los 13 corregidos en una vuelta; la vuelta 2 en vivo sin regresiones. Auto-aprobada.

## Decisiones propias

ADR-036 (bitácora sembrada con `actorNombre`), ADR-037 (verificación bajo demanda), ADR-038 (rangos y PUT completo) y
ADR-039 (barra de demo desde la Entrega 7) en `docs/decisiones.md`.

## Pendientes

- Catálogo de personas de una página (100) en los filtros (como en la Entrega 6).
- La verificación recorre todas las cadenas en la petición; en la Fase 2 puede ser un job (ADR-037).
- Alterar una checada es solo del demo; para volver a una cadena íntegra se recarga la página (o "Reiniciar demo" en la Entrega 8).
