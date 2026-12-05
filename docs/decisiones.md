# Decisiones (ADRs cortos)

Decisiones menores tomadas durante la construcción (§2.4 del prompt maestro: se deciden, se documentan y se sigue).
Formato: contexto → decisión → consecuencia. Las marcadas con **[validar]** conviene que las revise el responsable.

## ADR-001 · Instalación inicial de npm con `--legacy-peer-deps` (Entrega 0)

- **Contexto:** `ng new` falló en `npm install` con `Cannot read properties of null (reading 'edgesOut')`, un bug de
  npm 10.9 al resolver el peer set de `vitest`.
- **Decisión:** primera instalación con `--legacy-peer-deps` para generar el lockfile y después `npm install`
  normal; se verificó que `npm ci` funciona desde cero (es lo que usa el workflow).
- **Consecuencia:** el lockfile es estándar; no hay `.npmrc` con banderas especiales.

## ADR-002 · Paleta Ayu transcrita sin el paquete `ayu` instalado (Entrega 0) **[validar]**

- **Contexto:** §4 permite `ayu` como devDependency para tomar los colores, pero el entorno de permisos de la sesión
  bloqueó `npm install -D ayu`.
- **Decisión:** los primitivos `--ayu-*` de `src/styles.css` se transcribieron de la paleta oficial de Ayu (MIT):
  noche con los valores de la tabla de §7 (Ayu Dark Bordered) y día con Ayu Light (`#F8F9FA`, `#5C6166`,
  `#FFAA33`, `#399EE6`, `#86B300`, `#FA8D3E`, `#E65050`, `#A37ACC`).
- **Consecuencia:** cero dependencias nuevas. Pendiente: instalar `ayu` y contrastar los valores si se desea.

## ADR-003 · Ajustes de contraste WCAG AA sobre la paleta Ayu (Entrega 0)

- **Contexto:** varios colores de Ayu no llegan a 4.5:1 como texto: `muted` noche (`#565B66` = 2.8:1) y en día
  los colores de estado (`#86B300` = 2.4:1, `#FFAA33` = 1.8:1…).
- **Decisión:** se conservan los primitivos Ayu y los **tokens semánticos** de texto se ajustan sobre el mismo tono
  (misma matiz y saturación, solo luminosidad) hasta ≥ 4.5:1: `muted` noche `#7D8391`; día `muted #5F666E` (Entrega 8: antes `#697078`, que daba 4.47:1 sobre `surface-2`),
  `info #1773B4`, `success #5A7800`, `warning #B64F05`, `danger #DA1F1F`, `special #8955BE`, `accent-fg #A35F00`.
  El acento de día (`#FFAA33`) se usa como fondo de botón con texto oscuro (`on-accent`, 8:1).
- **Consecuencia:** AA en ambos temas; el aspecto sigue siendo Ayu.

## ADR-004 · Íconos SVG propios (`k-icon`) (Entrega 0)

- **Contexto:** el ERP usa Material Icons (fuente). Aquí no hay Angular Material ni CDNs (§3, §4).
- **Decisión:** set propio de íconos SVG 24×24 de trazo, dibujados inline desde `k-icons.ts`.
- **Consecuencia:** cero peticiones externas; `icon` en los k-components recibe un nombre tipado (`KIconName`).

## ADR-005 · Tipografía del sistema (Entrega 0)

- **Decisión:** pila `system-ui` / `ui-monospace`; no se descargan fuentes (cumple "sin CDNs, self-hosted" sin peso extra).

## ADR-006 · Nombres de archivo (Entrega 0)

- **Decisión:** componentes con el estilo del CLI v21 (`k-button.ts`, clase `KButton`); services, guards e
  interceptores con el sufijo que pide §9 (`auth.service.ts`, `token.interceptor.ts`).

## ADR-007 · `k-select` sobre Listbox de Angular Aria + overlay del CDK (Entrega 0)

- **Contexto:** el `Combobox` de `@angular/aria` 21 está orientado a inputs con filtro.
- **Decisión:** disparador `role="combobox"` + `ngListbox` (activedescendant, selección explícita) en un
  `cdkConnectedOverlay`. Teclado: flechas/Enter/Espacio abren, Esc cierra y devuelve el foco, typeahead de Aria.
- **Consecuencia:** misma API que el ERP (`options`, `multiple`, CVA) y accesibilidad de Aria.

## ADR-008 · Única importación de `mock-backend` en `app.config.ts` (Entrega 0)

- **Decisión:** el interceptor mock se registra en `app.config.ts` solo con `environment.useMock`. Una regla
  `no-restricted-imports` de ESLint impide importar `mock-backend/` desde cualquier otro archivo (pruebas incluidas,
  que usan `HttpTestingController`).
- **Consecuencia:** la Fase 2 borra la carpeta y esa línea.

## ADR-009 · `k-button` conserva el output `onClick` del ERP (Entrega 0)

- **Decisión:** se desactiva puntualmente `@angular-eslint/no-output-on-prefix` para mantener la API del ERP.
  Se agregan inputs propios: `loading`, `type`, `size`, `block`, `soloIcono`. Colores del ERP soportados:
  `primary`, `secondary`, `warn`, `green`, `orange`, `purple`, `gray`, `transparent`.

## ADR-010 · `data-theme` anidable (Entrega 0)

- **Decisión:** los tokens se declaran en `[data-theme='…']` (no solo `:root`) para que la galería muestre
  noche y día lado a lado. El atributo vive en `<html>` para toda la app.

## ADR-011 · Toasts por encima de los overlays (Entrega 0)

- **Decisión:** `k-toast` vive en la raíz con `z-index` mayor al del overlay del CDK para que un aviso se vea
  incluso con un modal abierto. El botón "Cerrar" del toast queda fuera de la trampa de foco; el toast se cierra
  solo (con pausa al enfocarlo) y no bloquea el modal.

## ADR-012 · La sesión guardada se confirma con el servidor al arrancar (Entrega 1)

- **Contexto:** el token y la persona viven en `sessionStorage`; sin validarlos, un JWT vencido o un `rol` editado a
  mano mostrarían el shell hasta la primera llamada a la API.
- **Decisión:** `provideAppInitializer` llama a `AuthService.validarSesion()` (`GET /auth/yo`) antes de evaluar
  guards. Con 401 cierra la sesión local; con falla de red conserva la local (el siguiente 401 la cerrará).
- **Consecuencia:** en el demo, recargar después de activar una invitación regresa a la semilla y pide login otra vez.

## ADR-013 · Abrir un enlace de un solo uso cierra la sesión abierta (Entrega 1)

- **Contexto:** la bandeja demo se ve dentro del shell; activar o restablecer con otra sesión abierta mezclaría cuentas.
- **Decisión:** `cerrarSesionAbiertaGuard` en `/activar/:token` y `/restablecer/:token` cierra la sesión local y avisa
  con un toast.

## ADR-014 · 401 manejado por petición con `HttpContextToken` (Entrega 1)

- **Decisión:** en vez de una lista de URLs públicas, los services marcan con `OMITIR_401_GLOBAL` las peticiones cuyo
  401 es parte del flujo (login, enlaces, logout, `yo`). El interceptor de errores solo cierra la sesión una vez aunque
  lleguen varios 401 y conserva la ruta en `volver`. `rutaSegura()` sanea `volver` (solo rutas internas, nunca pantallas
  de acceso).

## ADR-015 · Bundle inicial: imports directos en código eager y bandeja demo diferida (Entrega 1)

- **Contexto:** importar desde el barrel `shared/k-components` en código eager (`app.ts`, interceptores, layouts)
  metía todos los k-components al bundle inicial (530 kB > presupuesto de 500 kB).
- **Decisión:** el código eager importa cada componente desde su archivo; las features lazy siguen usando el barrel.
  La bandeja de correo demo se carga con `@defer (on idle)`. Resultado: ~364 kB.

## ADR-016 · Cerrar sesión y toasts (Entrega 1)

- **Decisión:** el aviso "Sesión expirada" es solo un toast (sin banner en el login). Logout siempre limpia la sesión
  local, incluso si la API falla.

## ADR-017 · Hora de México con desfase fijo UTC−06:00 (Entrega 2)

- **Contexto:** la semilla y los cálculos necesitan convertir horas locales de la Ciudad de México a UTC.
- **Decisión:** desde 2022 la CDMX no tiene horario de verano; `mxAUtc()` usa UTC−06:00 fijo. Para mostrar se sigue
  usando `Intl` con `America/Mexico_City`.
- **Consecuencia:** si la regla cambiara, solo se ajusta `DESFASE_MX_HORAS`.

## ADR-018 · Reloj con la hora del servidor (Entrega 2)

- **Decisión:** Checar calcula el desfase entre `JornadaHoy.ahora` y el reloj del dispositivo y muestra la hora del
  servidor; las horas de la jornada abierta se recalculan cada segundo en el cliente con las mismas reglas
  (`agruparJornadas`). El valor oficial siempre es el del servidor.

## ADR-019 · Panel "Modo demo" para probar el 409 (Entrega 2)

- **Contexto:** la UI solo ofrece la acción válida, así que no hay forma natural de ver una secuencia inválida.
- **Decisión:** con `environment.demo`, Checar muestra un panel plegable que envía cualquier tipo de checada; el
  servidor responde 409 y la pantalla lo avisa con un toast. No existe fuera del demo.

## ADR-020 · Semilla de checadas (Entrega 2)

- **Decisión:** desde el lunes de hace dos semanas hasta hoy (dos semanas completas más la actual) con patrones (`normal`, `temprano`, `tarde`, `partido`, `sobrecarga`, `flexible`,
  `nocturno`, `abierta`), ausencias ocasionales y ~8 % de checadas por Slack. La empleada y la admin demo empiezan
  hoy "fuera" para poder registrar su entrada. `sobrecarga` supera 46 h; `abierta` deja una jornada sin salida desde
  el último día hábil (> 12 h).

## ADR-021 · Configuración en `assets/mock/configuracion.json` (Entrega 3)

- **Decisión:** el límite semanal (46 h), la alerta de jornada (12 h), el aviso de semana sin confirmar y la
  retención se siembran desde `configuracion.json` y viven en `mock-db`. El cliente nunca los fija: los recibe en las
  respuestas (`limiteMinutos`) o, en la Entrega 7, por el endpoint de configuración.

## ADR-022 · La semana se identifica por su lunes (Entrega 3)

- **Decisión:** `/registro/semanas/:lunes` con la fecha del lunes en hora de México, y `?semana=YYYY-MM-DD` en Mi
  registro (sin parámetro = semana actual; no se navega a semanas futuras). Evita ambigüedades de semanas ISO.

## ADR-023 · Checadas vigentes y jornadas abiertas vencidas (Entrega 3)

- **Decisión:** las horas usan solo checadas vigentes (una corrección reemplaza a la checada que corrige, sin borrarla).
  Una jornada abierta suma horas hasta `alertaJornadaHoras`; pasado ese umbral se marca `abiertaVencida` y no suma,
  para que una salida olvidada no infle la semana (antes llegaba a 60 h). La persona lo corrige con una solicitud.
- **Decisión:** una jornada `incompleta` (otra ENTRADA sin SALIDA previa) tampoco suma, aunque tuviera comida:
  misma regla que la vencida y que el texto de la UI.
- **Decisión:** no se confirma una semana con una jornada abierta aún vigente (409 `JORNADA_ABIERTA`); los días sin
  salida (incompletos o vencidos) sí se pueden confirmar, con un aviso en el modal.
- **Decisión:** una solicitud cuenta como pendiente en la semana de la jornada que afecta (regla de la ENTRADA), no en
  la de su propia `ts`. Solo una solicitud pendiente por checada y del mismo tipo que la checada corregida.
- **Consecuencia:** la confirmación guarda una foto de `minutosTotales`; una corrección aprobada después no la altera.

## ADR-024 · Confirmar semana deshabilitado con motivo visible (Entrega 3)

- **Decisión:** el botón "Confirmar semana" se deshabilita cuando `puedeConfirmar` es `false` y la tarjeta explica el
  motivo que da el servidor. El servidor sigue validando: un 409 se muestra con su mensaje y se recarga la semana.

## ADR-025 · Corregir una checada concreta desde Checar (Entrega 3)

- **Decisión:** el detalle de la checada (drawer de Checar) ofrece "Solicitar corrección", que abre el mismo modal con
  el tipo fijo y envía `checadaId`. Desde Mi registro la solicitud es por día (sin `checadaId`), para checadas
  faltantes.

## ADR-026 · Tablero calculado en el servidor y refresco por sondeo (Entrega 4)

- **Decisión:** `GET /tablero` devuelve estado, KPIs y alertas ya calculados con las mismas funciones que Checar y Mi
  registro, así el back Go tiene una sola regla y los conteos cuadran. El tablero se actualiza solo cada 30 s con la
  pestaña visible, al volver a ella y al entrar a la pantalla (sin recargar la página); no hay WebSockets en la Fase 1.
- **Consecuencia:** en la Fase 2 el sondeo puede cambiarse por SSE sin tocar el contrato del recurso. En el demo la base
  vive en memoria por pestaña: el tablero refleja lo que se checa en la misma pestaña (al volver a la pantalla o en el
  siguiente sondeo), no lo de otra pestaña.
- **Decisión:** una jornada vencida (salida olvidada) no cuenta como "en jornada" sino como "sin salida", para no inflar
  quién está trabajando ahora.

## ADR-027 · Detalle de persona por query param (Entrega 4)

- **Decisión:** las alertas son links a `/admin?persona=<id>` (conservando `?area=`), que abren un drawer con el estado,
  las horas y las alertas de la persona. Se puede compartir el enlace y el botón "atrás" lo cierra. El drawer enlaza a
  Registros (`/admin/registros?persona=<id>`, Entrega 6). Al cerrarlo se regresa en el historial si se abrió desde la
  pantalla; si se llegó por enlace directo, se quita el parámetro sin agregar otra entrada.

## ADR-028 · Bajas sin borrar y reglas contra el autobloqueo (Entrega 5)

- **Decisión:** las personas nunca se borran. La baja conserva sus registros para consulta y exportación, invalida su
  sesión y el login le responde como credenciales incorrectas (sin revelar que existe). El admin no puede darse de baja
  ni cambiar su propio rol, para que siempre quede al menos quien administra.
- **Decisión:** cancelar una invitación deja a la persona en `baja`. Como nunca activó la cuenta, su correo se puede
  volver a invitar y se reutiliza el mismo registro; el correo de una persona que sí trabajó y se dio de baja no se
  reutiliza (409), para no mezclar historiales.
- **Decisión:** un área no se borra y solo se desactiva cuando ya no tiene personas activas ni invitadas; la clave es
  inmutable porque identifica el área en exportaciones.
- **Consecuencia:** reactivar a una persona dada de baja queda fuera de la Fase 1 (no lo pide el prompt); se anotará
  como pendiente.
- **Decisión:** el token de sesión lleva el rol; si un admin cambia el rol de otra persona, sus sesiones abiertas dejan
  de valer (401) y entra de nuevo con el rol correcto, en lugar de ver una navegación que ya no le corresponde.
- **Decisión:** la UI no ofrece "Dar de baja" en la fila propia; el servidor lo rechaza igual (409 `AUTO_BAJA`).

## ADR-029 · Menú de acciones en la capa superior (Entrega 5)

- **Decisión:** el panel de `k-menu` se muestra como popover manual (capa superior del navegador) y se coloca con la
  posición del disparador; se recoloca con scroll o cambio de tamaño. Así no lo recorta el contenedor con scroll
  horizontal de `k-table`. Sin dependencias nuevas (Popover API nativa; en pruebas sin la API se usa la clase `hidden`).

## ADR-030 · PDF con generador propio, sin dependencias (Entrega 6)

- **Contexto:** §4 limita las dependencias y §3 prohíbe llamadas externas; las librerías de PDF habituales pesan cientos
  de KB y traen fuentes.
- **Decisión:** `core/utils/pdf.ts` escribe PDF 1.4 a mano (Helvetica y Helvetica-Bold estándar con WinAnsiEncoding,
  carta horizontal, texto, líneas y rectángulos). Cubre acentos y ñ del español. No soporta caracteres fuera de
  WinAnsi (se sustituyen por `?`) ni texto con ajuste automático: las celdas se recortan con `…`.

## ADR-031 · Checada aprobada con IP y user-agent del admin, al final de la cadena (Entrega 6)

- **Decisión:** al aprobar, la checada nueva lleva el `ts` propuesto, pero la IP y el user-agent son los de quien aprueba
  (es quien la origina) y se encadena al final de la cadena de la persona (el orden de la cadena es de inserción, no de
  `ts`). `corrigeA` apunta a la original, que se conserva. Así la cadena verifica sin reescribir nada.

## ADR-032 · Aprobar no valida la secuencia del día (Entrega 6)

- **Decisión:** el servidor no rechaza una aprobación porque la secuencia resultante sea rara (p. ej. dos entradas): la
  corrección es justo para casos fuera de la regla y el admin la revisa con la checada original a la vista. Solo se
  impide corregir dos veces la misma checada (409 `CHECADA_YA_CORREGIDA`).

## ADR-033 · CSV protegido contra fórmulas (Entrega 6)

- **Decisión:** toda celda que empieza con `=`, `+`, `-`, `@`, tab o retorno se exporta con `'` al inicio (inyección de
  fórmulas en Excel). Afecta sobre todo a motivos y comentarios escritos por personas.

## ADR-034 · Periodo de registros de máximo 93 días (Entrega 6)

- **Decisión:** `GET /registros` acepta hasta 93 días (un trimestre) para acotar la respuesta y el PDF; la UI explica el
  límite antes de pedir. Para periodos más largos se exporta por partes.

## ADR-035 · Corregir una semana ya confirmada (Entrega 6)

- **Contexto:** la confirmación semanal es la firma de la persona sobre sus horas; una corrección aprobada después
  puede cambiarlas.
- **Decisión:** no se bloquea (la corrección puede ser justo lo que la persona pidió), pero la confirmación conserva
  la foto de sus horas (`minutosConfirmados`) y `GET /registros` devuelve también `minutosActuales`. Registros, el CSV y
  el PDF marcan la semana como "corregida después de confirmar". La persona puede volver a confirmarla cuando exista esa
  función (fuera de la Fase 1).

## ADR-036 · Bitácora sembrada y con el nombre del actor (Entrega 7)

- **Decisión:** la semilla genera la bitácora que habrían escrito los handlers (invitaciones, activaciones, bajas,
  checadas, solicitudes y confirmaciones, con sus fechas) para que el filtro por persona tenga datos desde el inicio.
  `GET /bitacora` devuelve `actorNombre` resuelto en el servidor (en Go, un join) para no depender del catálogo de
  personas paginado en el cliente.

## ADR-037 · Verificación de integridad bajo demanda (Entrega 7)

- **Decisión:** "Verificar integridad" recalcula todas las cadenas en una petición y reporta la primera checada rota
  por persona (con su posición y si falló el enlace o el hash). La verificación queda en la bitácora. Con el volumen de
  la Fase 1 es instantáneo; en la Fase 2 puede pasar a un job programado que guarde el último resultado.

## ADR-038 · Rangos de la configuración y PUT completo (Entrega 7)

- **Decisión:** `PUT /configuracion` recibe la configuración entera (es un documento pequeño, sin parches parciales).
  Límite semanal de 1 a 48 h (criterio de la historia); alerta de jornada de 1 a 24 h; retención de 2 a 10 años (el
  mínimo sigue el art. 804 LFT: el último año y uno más). Enteros en todos los casos. La bitácora guarda solo los
  campos que cambiaron.

## ADR-039 · Barra de demo desde la Entrega 7 (Entrega 7)

- **Contexto:** la revisión de la Entrega 7 pide alterar una checada "con la barra de demo", que según el prompt es
  de la Entrega 8.
- **Decisión:** la barra nace en la Entrega 7 con "Correo demo" (antes era un botón suelto) y "Alterar checada"
  (solo con sesión); la Entrega 8 le agrega cambiar de usuario, reset y Slack. Solo existe con `environment.demo`.

## ADR-040 · Slack simulado por un endpoint con sesión (Entrega 8)

- **Contexto:** el bot real de Slack llega en la Fase 2; el demo debe mostrar `/checar` sin la marca de Slack ni
  llamadas externas.
- **Decisión:** `POST /slack/comandos` recibe el texto del comando y responde siempre 200 con un mensaje efímero
  (`tipo` ok/info/error), como espera Slack. La sesión hace del vínculo usuario de Slack ↔ persona. La checada se
  registra con la misma función que la web (`registrarChecada`), dentro de la cola por persona, con `origen: slack`.
- **Consecuencia:** en la Fase 2 el endpoint cambia de autenticación (firma de Slack) pero no de reglas; en el demo se
  simula con un modal ("Simulación de Slack · /checar", opción "Simular Slack (/checar)" del menú Demo), que deja claro que la app no tiene
  chat propio.

## ADR-041 · Reiniciar el demo recargando la app (Entrega 8)

- **Decisión:** "Reiniciar demo" recarga la página en la URL base: la base en memoria se siembra de nuevo y se
  limpia la sesión del navegador. No se agrega un endpoint `/demo/reset` porque recargar ya da un estado limpio y
  garantiza que ningún signal guarde datos viejos. "Entrar como …" cierra la sesión local y hace login normal.

## ADR-042 · Aviso de cambios entre pantallas (Entrega 8)

- **Contexto:** una checada desde el chat no se reflejaba en Checar ni en el tablero abiertos detrás.
- **Decisión:** `SincronizacionService` expone un signal `cambios` que el chat incrementa al registrar; Checar y el
  tablero recargan con él. Checar también recarga al volver a la pestaña (`visibilitychange`). En la Fase 2 el mismo
  punto puede alimentarse de SSE o WebSocket sin tocar las pantallas.

## ADR-043 · `muted` del tema día más oscuro (Entrega 8)

- **Contexto:** la auditoría de accesibilidad de la Entrega 8 midió 4.47:1 del texto `muted` sobre `surface-2` en el
  tema día.
- **Decisión:** `--k-muted` pasa de `#697078` a `#5f666e` en el tema día (≥ 4.5:1 sobre `bg`, `surface` y
  `surface-2`). El resto de la paleta Ayu Light no cambia.

## ADR-044 · README sin logo en el hero y sin contraseñas (Entrega 8)

- **Decisión:** el logo es blanco con fondo transparente (para `mask-image`) y no se ve en el README de GitHub en tema
  claro; el hero usa la captura de Checar. La tabla de usuarios demo lista roles y correos; las contraseñas siguen
  solo en el aviso "Modo demo" del login (§3) y la barra de demo permite entrar sin escribirlas.

## ADR-045 · Nombres explícitos en la barra de demo (posterior a la Entrega 8)

- **Contexto:** "Abrir chat" y "Abrir correo demo" sugerían funciones propias de la app (un chat integrado, un
  buzón).
- **Decisión:** todo lo simulado vive en el único menú **Demo**: "Simular Slack (/checar)" y "Simular correos
  (invitación y contraseña)", junto a cambiar de usuario, alterar una checada y reiniciar. Los modales explican qué
  imitan y que en la Fase 2 lo hacen Slack y el correo real.
