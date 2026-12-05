# Entrega 5 — Personas y áreas · KE20-9488

## Objetivo

Administración de personas: lista con búsqueda (sin acentos), filtros por área, rol y estado, orden y paginación;
invitar desde un drawer; reenviar o cancelar invitaciones; cambiar rol o área; dar de baja sin borrar registros.
Catálogo de áreas: crear, renombrar y activar o desactivar. Todo queda en la bitácora. Nuevos k-components:
`k-table` y `k-pagination`; `k-menu` pasa a la capa superior (popover).

## Commits

Rango `entrega-4..entrega-5`.

```
c21a6a3 feat(k-table): agregar tabla con plantillas de celda, orden y paginación (k-pagination) [KE20-9488]
bd9913b docs(componentes): agregar k-table y k-pagination a la galería [KE20-9488]
aa9258e test(k-table): usar OnPush en el componente anfitrión de la prueba [KE20-9488]
de32a88 feat(personas): agregar modelos de administración de personas y áreas [KE20-9488]
320e9a2 feat(mock-backend): agregar administración de personas, invitaciones y catálogo de áreas [KE20-9488]
3e29950 feat(personas): agregar servicios de personas y áreas para la administración [KE20-9488]
1864868 feat(personas): agregar drawer para invitar o cambiar rol y área [KE20-9488]
82c0cb2 feat(personas): agregar lista de personas con filtros y catálogo de áreas [KE20-9488]
79aff98 test(checadas): independizar del día y la hora la prueba de jornada que cruza medianoche [KE20-9488]
516212b fix(k-menu): mostrar el panel en la capa superior para que no lo recorte un contenedor con scroll [KE20-9488]
5a03c86 fix(personas): ajustar filtros y tabla para 375 px [KE20-9488]
36341b8 docs: documentar endpoints de personas y áreas y decisiones de la Entrega 5 [KE20-9488]
db14c15 fix(areas): validar el largo del nombre en el servidor y la clave sin acentos en el cliente [KE20-9488]
13dc8d6 fix(k-pagination): conservar el foco al cambiar de página y acotar el rango [KE20-9488]
7206283 test(k-menu): cubrir cierre con Esc, foco y limpieza de listeners [KE20-9488]
7db044d fix(mock-backend): validar filtros y nombres, sincronizar la invitación e invalidar sesiones con rol viejo [KE20-9488]
f32ab62 fix(personas): ocultar la baja propia, evitar envíos dobles, foco estable y página válida tras cambios [KE20-9488]
71da996 fix(areas): cancelar recargas viejas, avisar datos desactualizados y evitar envíos dobles [KE20-9488]
4e514b1 docs(api): precisar bitácora, sesiones y validaciones de personas [KE20-9488]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador`. Dos vueltas.

| #   | Paso (§10)                        | Resultado | Observado                                                                                                                                                          |
| --- | --------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Invitar a una persona             | ✅        | Drawer "Invitar persona"; toast "Invitación enviada"; la búsqueda "lucia" (sin acento) la muestra como Invitada/o con "Vence 08 dic 2026".                         |
| 2   | Invitar un correo duplicado       | ✅        | 409 `CORREO_DUPLICADO`: el campo correo muestra "Ya existe una persona con ese correo" y el drawer sigue abierto.                                                  |
| 3   | Reenviar y cancelar la invitación | ✅        | Invitación vencida: reenviar la renueva (nuevo vencimiento, toast); cancelar pide confirmación y la persona sale de "Invitadas".                                   |
| 4   | Baja e intentar entrar            | ✅        | Baja de la empleada demo con confirmación; al cerrar sesión e intentar entrar con su cuenta: "Correo o contraseña incorrectos." (no revela la baja).               |
| 5   | Cambiar el área                   | ✅        | Drawer "Editar persona" con nombre y correo bloqueados; toast "Persona actualizada" y la fila muestra Calidad (QA).                                                |
| 6   | Darse de baja a uno mismo         | ✅        | Vuelta 1: el servidor respondió 409 "No puedes darte de baja a ti mismo." Vuelta 2: la fila propia ya no ofrece la opción.                                         |
| —   | Áreas                             | ✅        | Desactivar SCM (con personas): 409 en toast; desactivar MKT (vacía): "Inactiva"; clave duplicada "scm" marcada en el campo; "COM · Compras" creada con Enter.      |
| —   | Menú en tabla                     | ✅        | Vuelta 1: el menú de acciones quedaba recortado por el scroll de la tabla (corregido con popover); teclado: Enter abre, flechas, Esc cierra y regresa el foco.     |
| —   | 375 px y dos temas                | ✅        | Vuelta 1: la tabla se desbordaba y los filtros ocupaban la pantalla (corregido: área y rol en la línea secundaria, filtros en dos columnas). Día y noche legibles. |
| —   | Foco y paginación                 | ✅        | Vuelta 2: al llegar a la última página el foco pasa a "Anterior"; tras una baja el foco va al título "Personas".                                                   |
| —   | Consola                           | ✅        | Sin errores.                                                                                                                                                       |

## Segunda opinión (subagente)

| #   | Hallazgo                                                    | Resolución                                                                                    |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | "Dar de baja" en la fila propia                             | Corregido: no se ofrece + prueba; el servidor sigue con 409 `AUTO_BAJA`.                      |
| 2   | Foco perdido al desaparecer el menú tras baja o cancelación | Corregido: el foco va al título al recargar.                                                  |
| 3   | Paginación con `disabled` nativo perdía el foco al cargar   | Corregido: mientras carga ignora el clic; en el borde el foco pasa al otro botón + prueba.    |
| 4   | Página vacía tras cambios ("Página 2 de 1")                 | Corregido: se va a la última página con datos y k-pagination acota el rango + prueba.         |
| 5   | Bitácora de invitaciones con el id de la persona            | Corregido: id de la invitación y `personaId` en `despues`; cancelar registra también la baja. |
| 6   | `areaId` inexistente en `GET /personas` no daba 422         | Corregido + prueba.                                                                           |
| 7   | Cambiar el rol fallaba si el área actual estaba inactiva    | Corregido: el área se valida solo si cambia.                                                  |
| 8   | Nombre sin tope                                             | Corregido: 3 a 120 caracteres en servidor y formulario.                                       |
| 9   | Invitación pendiente con rol/área viejos                    | Corregido: se sincroniza al editar.                                                           |
| 10  | `persona.reinvitada` perdía datos anteriores                | Corregido: guarda nombre, rol y área antes y después.                                         |
| 11  | Doble Enter en Nueva área                                   | Corregido: guarda con `enviando`.                                                             |
| 12  | Enter no enviaba el drawer de persona                       | Corregido: submit oculto + guarda + prueba de doble envío.                                    |
| 13  | Recargas de áreas sin cancelar y sin aviso de datos viejos  | Corregido: `switchMap` y aviso "se muestran los últimos datos".                               |
| 14  | Doble clic en reenviar o activar/desactivar                 | Corregido: petición en curso bloquea repeticiones.                                            |
| 15  | Dos regiones `aria-live` simultáneas                        | Corregido: queda solo la de la paginación.                                                    |
| 16  | Sesión con el rol viejo tras cambiar el rol                 | Corregido: el token con rol distinto da 401 (vuelve a entrar) + prueba; ADR-028.              |
| 17  | k-menu sin prueba de cierre ni limpieza                     | Agregada: Esc, foco al disparador y `removeEventListener`.                                    |
| 18  | Faltaban pruebas de UI de criterios                         | Agregadas: 409 en el drawer, confirmar baja y recargar, sin baja propia.                      |

Juicio: todo resuelto en una vuelta; la vuelta 2 en vivo no encontró regresiones. Auto-aprobada.

## Decisiones propias

ADR-028 (bajas sin borrar, reglas contra el autobloqueo, sesiones con rol viejo) y ADR-029 (menú en la capa superior)
en `docs/decisiones.md`.

## Pendientes

- Reactivar a una persona dada de baja no está en la Fase 1.
- El drawer de persona enfoca primero el botón de cerrar (patrón del `k-drawer`), no el primer campo.
