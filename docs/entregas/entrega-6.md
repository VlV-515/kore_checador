# Entrega 6 — Solicitudes admin, registros y export · KE20-9489

## Objetivo

El admin revisa las solicitudes de corrección con la checada original a la vista y las aprueba (crea una checada nueva
con `corrigeA`, encadenada al final de la cadena de hashes; la original se conserva y deja de contar) o las rechaza con
un comentario obligatorio. Consulta de registros por persona y periodo (máximo 93 días) con horas por día, checadas
reemplazadas tachadas y correcciones marcadas, confirmaciones semanales y solicitudes. Exportación CSV con BOM UTF-8
para Excel y PDF generado sin dependencias. El drawer del tablero enlaza a los registros de la persona.

## Commits

Rango `entrega-5..entrega-6`.

```
89c1b19 feat(registros): agregar modelos de registros por periodo y resolución de solicitudes [KE20-9489]
f4d9bca feat(mock-backend): aprobar o rechazar solicitudes y consultar registros por persona y periodo [KE20-9489]
a5e2730 feat(solicitudes): agregar servicios para resolver solicitudes y consultar registros [KE20-9489]
22f2a87 feat(solicitudes): agregar revisión de solicitudes para aprobar o rechazar con comentario [KE20-9489]
a14b49c feat(export): agregar CSV con BOM, descarga local y generador de PDF sin dependencias [KE20-9489]
2e3251d feat(registros): agregar consulta por persona y periodo con correcciones y exportación CSV y PDF [KE20-9489]
55a3056 feat(tablero): enlazar el detalle de la persona con sus registros [KE20-9489]
8445336 fix(mock-backend): vincular la semilla de solicitudes a la checada que corrigen [KE20-9489]
3643b0b fix(solicitudes): mostrar el motivo en la celda de corrección y segundos de la original [KE20-9489]
aa146e4 fix(k-table): contener el texto oculto de encabezados para no desbordar en móvil [KE20-9489]
af31197 docs(registros): documentar aprobar, rechazar, registros, export y sus decisiones [KE20-9489]
a3523fe fix(mock-backend): serializar rechazos con aprobaciones, excluir invitados y devolver horas actuales de semanas confirmadas [KE20-9489]
937ca67 fix(pdf): marcar el archivo como binario y completar la tabla WinAnsi [KE20-9489]
810a560 fix(registros): enfocar el título al cambiar de vista, validar fechas reales y marcar semanas corregidas tras confirmar [KE20-9489]
556ed94 docs(registros): precisar reglas de registros y resolución simultánea, ADR-035 [KE20-9489]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)              | Resultado      | Observado                                                                                                                                                                                                                                          |
| --- | ----------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Aprobar una solicitud   | ✅             | Solicitud de Natalia (fin de comida 16:30:50 → 16:00, IP original 203.0.113.33): toast, la lista se actualiza y el foco va al título. En Registros, 30 nov muestra 16:30 tachada y "16:00 Fin de comida · corrección"; horas del día recalculadas. |
| 2   | Rechazar sin comentario | ✅             | El drawer bloquea el envío: "Este campo es requerido" en el comentario; el servidor también exige 5 a 500 caracteres.                                                                                                                              |
| 3   | Exportar un mes a CSV   | ✅ (contenido) | `registros-2026-11-01_2026-11-30.csv`: BOM EF BB BF, 866 líneas, hora de México, columnas con IP, corrección vinculada y semana confirmada. Excel no se puede abrir en el panel: se verificó el contenido; abrirlo en Excel queda para el usuario. |
| 4   | Exportar a PDF          | ✅ (bytes)     | `registros-2026-11-01_2026-11-30.pdf`: `%PDF-1.4`, 16 páginas, 117 KB; el panel no muestra PDFs desde blob: se validó estructura y xref con pruebas unitarias.                                                                                     |
| —   | Semilla                 | ✅             | Vuelta 1: aprobar una solicitud sembrada como "faltante" duplicaba el fin de comida. Corregido: la semilla vincula cada solicitud a la checada que corrige.                                                                                        |
| —   | Ancho medio (800 px)    | ✅             | Vuelta 1: "Revisar" quedaba fuera de la vista. Corregido: el motivo pasa a la celda de corrección (2 líneas).                                                                                                                                      |
| —   | 375 px y dos temas      | ✅             | Vuelta 1: el texto oculto de los encabezados de `k-table` ensanchaba el documento a 644 px. Corregido con `relative` en el contenedor. Día y noche legibles.                                                                                       |
| —   | Teclado y foco          | ✅             | Vuelta 2: al ver el detalle o volver a todas, el foco va al título. Enter en "Revisar" abre el drawer con el foco dentro; Esc cierra y el foco vuelve al botón.                                                                                    |
| —   | Consola                 | ✅             | Sin errores.                                                                                                                                                                                                                                       |

## Segunda opinión (subagente)

| #   | Hallazgo                                                                                                    | Resolución                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | Rechazar no usaba la cola por persona: con una aprobación en curso se podían registrar las dos resoluciones | Corregido: rechazar entra a la misma cola y revalida + prueba con las dos peticiones a la vez.                           |
| 2   | Corregir una semana ya confirmada no dejaba rastro visible                                                  | Decidido (ADR-035): se permite; `minutosActuales` y la marca "corregida después" en Registros, CSV y PDF + prueba.       |
| 3   | Foco perdido al pasar al detalle o volver a todas                                                           | Corregido: el foco va al título.                                                                                         |
| 4   | Respuesta de una solicitud vieja cerraba el drawer de otra o dejaba botones bloqueados                      | Corregido: solo toca la vista si sigue abierta la misma solicitud; al abrir se reinicia `enviando`.                      |
| 5   | Faltaban pruebas                                                                                            | Agregadas: `CHECADA_YA_CORREGIDA`, simultáneas, 403 en rechazar, filtro de área, 422 por ids, invitadas, bajas.          |
| 6   | Con `personaId` de una invitada sí salía                                                                    | Corregido: nunca se incluyen invitadas; doc precisado para bajas.                                                        |
| 7   | Fechas imposibles (2026-02-30) pasaban el filtro del cliente                                                | Corregido: validación de ida y vuelta como el servidor.                                                                  |
| 8   | Fecha borrada: se exportaba el periodo anterior                                                             | Corregido: aviso y exportación bloqueada hasta completar las fechas.                                                     |
| 9   | Catálogo de personas de una sola página (100)                                                               | Pendiente: la semilla tiene 24 personas; en la Fase 2 conviene que `GET /solicitudes` traiga el nombre.                  |
| 10  | Salida de una jornada que cruza la medianoche del último día no sale en `checadas`                          | Documentado en el contrato.                                                                                              |
| 11  | Una corrección corregida otra vez ocultaba la original                                                      | Corregido: se recorre toda la cadena `corrigeA`.                                                                         |
| 12  | Aprobar una checada faltante puede duplicar el tipo del día                                                 | Pendiente (ADR-032: el admin decide); mostrar las checadas del día en el drawer queda como mejora.                       |
| 13  | PDF sin línea binaria y con WinAnsi incompleto                                                              | Corregido.                                                                                                               |
| 14  | Tras fallar otro filtro se mostraba la lista anterior                                                       | Corregido: la lista solo se muestra si corresponde al filtro.                                                            |
| 15  | "Ver registros" del tablero es un `<a>` con clases                                                          | Se mantiene: es un enlace de navegación con tokens; `k-button` no admite `routerLink` (pendiente para el design system). |
| 16  | "Hoy" no se recalculaba después de medianoche                                                               | Corregido en los atajos "Este mes" y "Mes anterior".                                                                     |

Juicio: 13 corregidos, 1 documentado y 2 pendientes menores en una vuelta; la vuelta 2 en vivo (foco al título, aviso de fecha incompleta, consola) sin regresiones. Auto-aprobada.

## Decisiones propias

ADR-030 (PDF con generador propio), ADR-031 (checada aprobada con IP y user-agent del admin, al final de la cadena),
ADR-032 (aprobar no valida la secuencia), ADR-033 (CSV protegido contra fórmulas), ADR-034 (periodo de 93 días) y ADR-035 (corregir una semana confirmada) en
`docs/decisiones.md`.

## Pendientes

- Abrir el CSV en Excel y el PDF en un visor: verificación del usuario (el panel no los muestra).
- Catálogo de personas de una página (100) en Solicitudes y Registros.
- Aprobar una checada faltante no advierte si ya hay otra del mismo tipo ese día.
- `k-button` sin variante de enlace (`routerLink`).
- La semana en curso cuenta como "sin confirmar" en el resumen ("0 de 1") aunque todavía no se puede confirmar.
- Semanas anteriores al alta de una persona cuentan como no confirmadas.
