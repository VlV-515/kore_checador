# Entrega 8 — Demo final · KE20-9491

## Objetivo

Chat simulado "#checador" (sin la marca de ningún producto) donde `/checar entrada|comida|salida|estado` responde como
bot con mensajes efímeros y registra con `origen: slack` y las mismas reglas que la web. Barra de demo con cambiar de
usuario, abrir correo y chat, alterar una checada y reiniciar. Checar y el tablero se actualizan al checar desde el
chat. Contrato de la API completo, README final con capturas en día y noche y guion de presentación de 10 minutos.

## Commits

Rango `entrega-7..entrega-8` (más el commit de cierre).

```
ed93288 refactor(checadas): extraer el registro de checadas para reutilizarlo desde otros orígenes [KE20-9491]
f10d6d7 feat(slack): agregar comando /checar del bot con origen slack en el backend simulado [KE20-9491]
718e562 feat(demo): agregar chat simulado para enviar comandos /checar [KE20-9491]
5806b73 feat(demo): ampliar la barra de demo con chat, cambio de usuario y reinicio [KE20-9491]
c7d1ac7 fix(k-menu): recolocar el panel cuando cambia su alto para abrir hacia arriba cerca del borde [KE20-9491]
cd4d0c0 feat(checar): recargar Checar y el tablero cuando se registra una checada desde el chat [KE20-9491]
1a4088b fix(tema): oscurecer muted del tema día para llegar a 4.5:1 sobre surface-2 [KE20-9491]
a5d707c fix(shell): dejar espacio a la barra de demo en el pie del sidebar [KE20-9491]
c5ccc7e docs(api): documentar POST /slack/comandos y la barra de demo [KE20-9491]
88b4433 docs(decisiones): registrar ADR 040 a 044 de la entrega 8 [KE20-9491]
7dbde21 docs(readme): publicar README final con capturas en día y noche [KE20-9491]
4e59edc docs: agregar guion de presentación de 10 minutos [KE20-9491]
4a3c371 fix(a11y): dar nombre accesible con la persona a los botones Revisar de solicitudes [KE20-9491]
a0685f1 fix(slack): resolver /checar comida dentro de la cola por persona e ignorar opciones heredadas [KE20-9491]
b4f900b fix(demo): borrar el chat al cambiar de cuenta, no robar el foco con cada respuesta y cambiar de usuario sin perder la sesión si falla [KE20-9491]
c5d19d8 docs(readme): actualizar capturas del chat simulado con el pie del sidebar despejado [KE20-9491]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)                                            | Resultado | Observado                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `/checar entrada` en el chat, ver en Checar y tablero | ✅        | El bot responde "Entrada registrada a las 08:26"; Checar muestra "En jornada" y la checada "Entrada · Slack" sin recargar; el tablero de admin cuenta 1 en jornada. Vuelta 1: Checar no se enteraba (corregido con `SincronizacionService`).                                                                      |
| 2   | Comando inválido                                      | ✅        | `/checar algo` responde en rojo con la lista de comandos; no registra nada.                                                                                                                                                                                                                                       |
| 3   | Reset                                                 | ✅        | "Reiniciar demo" vuelve a la semilla (en jornada 0) conservando la sesión.                                                                                                                                                                                                                                        |
| 4   | Guion completo                                        | ✅        | Login con "Usar cuenta de empleado", entrada, `/checar comida`, confirmar semana anterior, solicitud de corrección, "Entrar como administración", aprobar, invitar (llega al correo demo), verificar integridad (íntegra → alterar → "Una cadena rota"), configuración 60 (rechazado: máximo 48) y 40 (guardado). |
| —   | 375 px                                                | ✅        | Barra de demo y chat usables; sin desbordamiento.                                                                                                                                                                                                                                                                 |
| —   | Día y noche                                           | ✅        | Auditoría manual (nombres, labels, alt, ids, `lang`, h1 y contraste) en todas las páginas. Vuelta 1: `muted` del tema día daba 4.47:1 sobre `surface-2`; corregido (ADR-043).                                                                                                                                     |
| —   | Teclado                                               | ✅        | El chat enfoca el campo al abrir, Esc cierra y devuelve el foco; el menú Demo abre hacia arriba cerca del borde (vuelta 1: abría fuera de la pantalla). Botones "Revisar" con nombre accesible por persona.                                                                                                       |
| —   | Consola                                               | ✅        | Sin errores durante todo el guion.                                                                                                                                                                                                                                                                                |
| —   | Vuelta 2                                              | ✅        | Al cambiar de cuenta el chat empieza vacío; el foco se queda en el campo al llegar la respuesta; el enlace "Design system" ya no queda bajo la barra.                                                                                                                                                             |

## Segunda opinión (subagente)

| #   | Hallazgo                                                         | Resolución                                                                                                                                                                         |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | El enlace "Design system" quedaba bajo la barra de demo          | Ya corregido antes de la revisión (`pb-20` en el pie del sidebar con `demo`); se verificó la posición (717 px vs. 736 px) y se rehicieron las capturas del chat, que eran previas. |
| 2   | El chat conservaba los mensajes al cambiar de cuenta             | Corregido: se borra cuando cambia la persona + prueba.                                                                                                                             |
| 3   | `/checar comida` decidía inicio/fin fuera de la cola por persona | Corregido: `COMIDA` se resuelve dentro de `registrarEnOrden` + prueba de dos envíos simultáneos. También se ignoran opciones heredadas (`constructor`, `__proto__`) + prueba.      |
| 4   | Cada respuesta del bot movía el foco al campo                    | Corregido: el foco solo va al campo al abrir.                                                                                                                                      |
| 5   | Cambiar de usuario cerraba la sesión antes del login             | Corregido: el login reemplaza la sesión al responder; si falla, la actual sigue.                                                                                                   |
| 6   | `setTimeout` del foco sin limpieza                               | Corregido con la limpieza del `effect`.                                                                                                                                            |
| 7   | Contraseña demo duplicada en el spec                             | Corregido: usa `USUARIOS_DEMO`.                                                                                                                                                    |

Juicio: los 7 atendidos en una vuelta; la vuelta 2 en vivo sin regresiones. Auto-aprobada.

## Decisiones propias

ADR-040 (Slack simulado por endpoint con sesión), ADR-041 (reiniciar recargando), ADR-042 (aviso de cambios entre
pantallas), ADR-043 (`muted` del tema día) y ADR-044 (README sin logo en el hero y sin contraseñas) en
`docs/decisiones.md`.

## Pendientes

- Lighthouse (criterio: accesibilidad ≥ 90) no se corrió: no está instalado y bajarlo es una dependencia nueva. Se
  hizo una auditoría manual equivalente; queda para correrlo en Pages.
- Revisar el README en GitHub y el deploy de Pages en el navegador (el filtro de privacidad local impide abrir esas URLs
  desde esta sesión).
- Aprobar una checada faltante no avisa si ya existe una del mismo tipo ese día.
- Export CSV y PDF: abrirlos en Excel y un visor PDF.
