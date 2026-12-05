# Entrega 2 — Checar (home del empleado) · KE20-9485

## Objetivo

Pantalla Checar mobile-first: reloj con la hora del servidor, botón con la acción válida según el estado, horas del
día sin la comida, timeline del día y detalle de cada checada (IP, user-agent, hash y hash anterior). Backend
simulado con checadas append-only, hash SHA-256 encadenado por persona, secuencia validada (409) y semilla de dos
semanas. Nuevos k-components: `k-badge`, `k-stat`, `k-timeline`.

## Commits

Rango `entrega-1..entrega-2`.

```
c22fa62 feat(checadas): agregar modelo Checada y cálculo de horas por jornada [KE20-9485]
95b08db refactor(mock-backend): mover ipDe a red.ts para evitar dependencias circulares [KE20-9485]
92f47a2 feat(mock-backend): agregar checadas con hash encadenado, secuencia validada y semilla de dos semanas [KE20-9485]
089111e feat(k-badge): agregar etiqueta de estado con tonos del tema [KE20-9485]
6d936ca feat(k-stat): agregar indicador numérico con estado de carga [KE20-9485]
2465644 feat(k-timeline): agregar línea de tiempo con eventos seleccionables [KE20-9485]
33d9a89 feat(k-components): exportar badge, stat y timeline [KE20-9485]
e9beb28 feat(checadas): agregar ChecadasService [KE20-9485]
9f31a35 feat(checadas): agregar textos, íconos y tonos por tipo de checada [KE20-9485]
741839d feat(checar): agregar home del empleado con reloj, acción válida, horas y timeline [KE20-9485]
d58a76e docs(componentes): agregar badge, stat y timeline a la galería [KE20-9485]
6556f3a fix(checar): ajustar stats para móvil y mostrar fecha en jornadas abiertas de otro día [KE20-9485]
d086035 docs: documentar endpoints de checadas, hash y decisiones de la Entrega 2 [KE20-9485]
a54ea7e docs(readme): agregar fila de la Entrega 2 [KE20-9485]
56c2521 fix(horas): cerrar como incompleta una jornada sin salida [KE20-9485]
332310c fix(mock-backend): serializar checadas por persona, hora monótona y jornada terminada hoy en hoy [KE20-9485]
c764750 fix(checar): usar horas del servidor, reloj alineado, toasts solo de negocio y avisos accesibles [KE20-9485]
d6ae60a fix(k-timeline): anunciar la acción y el evento en curso [KE20-9485]
699baf0 docs(api): fijar JSON canónico, vector de hash y atomicidad de checadas [KE20-9485]
1d2e45c fix(checar): rotular la jornada terminada hoy que empezó otro día [KE20-9485]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)             | Resultado | Observado                                                                                                                                                                             |
| --- | ---------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Registrar Entrada      | ✅        | Toast "Entrada registrada a las 22:38."; estado "En jornada" con punto animado; botones Iniciar comida / Registrar salida.                                                            |
| 2   | Inicio y fin de comida | ✅        | Estado "En comida" y luego "En jornada"; la comida no suma a las horas trabajadas.                                                                                                    |
| 3   | Registrar Salida       | ✅        | Estado "Fuera de jornada"; timeline con las 4 checadas. Vuelta 2: la salida de una jornada que empezó ayer (persona `abierta`) conserva el timeline y la rotula "Jornada del 03 dic". |
| 4   | Detalle con hash       | ✅        | Drawer con tipo, fecha y hora con segundos, origen, IP (203.0.113.x), user-agent, hash y hash anterior; Esc cierra.                                                                   |
| 5   | Secuencia inválida     | ✅        | Panel "Modo demo" envía SALIDA estando fuera: 409 y toast "No puedes registrar SALIDA sin una ENTRADA."                                                                               |
| 6   | Móvil y dos temas      | ✅        | 375 px noche y día: botones grandes a lo ancho; "Sin comida" se partía en dos líneas (corregido a HH:MM + detalle).                                                                   |
| —   | Jornada abierta > 12 h | ✅        | Aviso con fecha y hora de la entrada; timeline con fecha para la checada de otro día.                                                                                                 |
| —   | Consola                | ✅        | Sin errores.                                                                                                                                                                          |

## Segunda opinión (subagente)

| #   | Hallazgo                                                       | Resolución                                                                                        |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | La salida de una jornada de otro día vaciaba "hoy"             | Corregido: incluye la jornada que terminó hoy + prueba.                                           |
| 2   | La ausencia aleatoria podía borrar la jornada abierta sembrada | Corregido: los casos sembrados no tienen ausencias.                                               |
| 3   | Carrera entre validar y guardar (cadena bifurcada)             | Corregido: cola por persona + prueba con dos ENTRADA simultáneas; contrato pide atomicidad en Go. |
| 4   | Jornada sin SALIDA sumaba horas hasta la siguiente ENTRADA     | Corregido: queda `incompleta` sin sumar + prueba.                                                 |
| 5   | Toast duplicado en 5xx/403                                     | Corregido: la pantalla solo avisa 409/422.                                                        |
| 6   | Pruebas de criterios faltantes                                 | Agregadas: 409 + toast, doble clic, body con ts/ip/hash ignorado, vector de hash.                 |
| 7   | `ts` podía retroceder                                          | Corregido: hora monótona por persona.                                                             |
| 8   | Horas recalculadas en el cliente                               | Corregido: parte de los minutos del servidor y solo suma el tramo en curso.                       |
| 9   | Cómputo cada segundo                                           | Corregido: lo que no necesita el segundo depende del minuto.                                      |
| 10  | Reloj con deriva                                               | Corregido: `setTimeout` alineado al segundo; desfase compensa la mitad del viaje.                 |
| 11  | Textos vivos que se re-anunciaban                              | Corregido: `<time>` a nivel de minuto; región viva siempre montada; sin horas en el aviso.        |
| 12  | Timeline sin acción anunciada                                  | Corregido: "Ver detalle:" y "(en curso)" para lectores + `aria-current`.                          |
| 13  | JSON canónico ambiguo frente a Go                              | Corregido: contrato con reglas exactas y vector de referencia.                                    |

Juicio: todo resuelto en una vuelta; la vuelta 2 en vivo no encontró regresiones. Auto-aprobada.

## Decisiones propias

ADR-017 a ADR-020 en `docs/decisiones.md`.

## Pendientes

- El umbral de 12 h es fijo hasta la configuración de la Entrega 7.
