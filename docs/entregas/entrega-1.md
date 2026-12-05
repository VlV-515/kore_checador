# Entrega 1 — Autenticación y shell · KE20-9484

## Objetivo

Acceso con usuarios propios del checador: login (error genérico), activación de cuenta por invitación de un solo uso
(72 h) con contraseña y aceptación del aviso de privacidad y del acuerdo de registro de jornada, recuperación de
contraseña (enlace de 1 h), bandeja de correo simulada para el demo, guards por sesión y rol, interceptores de token
y errores, y el shell autenticado con navegación por rol (empleado / administración). Nuevos k-components:
`k-checkbox`, `k-avatar`, `k-drawer` y `k-menu`.

## Commits

Rango `entrega-0..entrega-1`. Los dos primeros (`KE20-9483`) completan la documentación de la Entrega 0; la
Entrega 1 empieza en `36cbfda`.

```
18d59d0 docs(entrega): agregar bitácora de la entrega 0 [KE20-9483]
1ab04c1 docs(decisiones): agregar ADR-011 de toasts sobre overlays [KE20-9483]
36cbfda feat(modelos): agregar persona, área, invitación, auth, correo y bitácora [KE20-9484]
9d9f74a feat(api): agregar semilla ficticia de áreas y personas [KE20-9484]
fde81e0 feat(api): agregar mock-db en memoria con semilla relativa a hoy y PRNG fijo [KE20-9484]
b24b098 feat(api): agregar JWT falso, sesión y permisos por rol en el mock [KE20-9484]
af01e83 feat(api): agregar endpoints de autenticación, invitación, recuperación y correos demo [KE20-9484]
ed08113 docs(api): documentar endpoints de autenticación [KE20-9484]
dda2096 perf(api): cargar handlers y semilla del mock de forma diferida [KE20-9484]
205bbca feat(auth): agregar AuthService (contrato + implementación HTTP) con sesión en sessionStorage [KE20-9484]
7f2379a feat(auth): agregar guards de sesión y de rol [KE20-9484]
916800b feat(auth): agregar interceptores de token y de errores globales [KE20-9484]
85a5231 feat(k-checkbox): agregar casilla con ControlValueAccessor [KE20-9484]
d87be4c feat(k-avatar): agregar avatar con iniciales [KE20-9484]
39d76ee feat(k-drawer): agregar panel lateral con FocusTrap y cierre con Esc [KE20-9484]
238e96f feat(k-menu): agregar menú de acciones sobre Angular Aria [KE20-9484]
35fdc82 feat(k-components): exportar checkbox, avatar, drawer y menú [KE20-9484]
d36c757 feat(validators): agregar validadores de contraseña y errores de servidor [KE20-9484]
6a9eeec feat(en-construccion): agregar página temporal para secciones por entregar [KE20-9484]
636e3ea feat(legal): agregar aviso de privacidad y acuerdo de registro de jornada [KE20-9484]
1f9771d feat(demo): agregar bandeja de correo simulada y usuarios demo [KE20-9484]
76701cf feat(auth): agregar pantalla de login con aviso de modo demo [KE20-9484]
c4be193 feat(auth): agregar recuperación y restablecimiento de contraseña [KE20-9484]
11bec2a feat(auth): agregar activación de cuenta por invitación [KE20-9484]
7941612 feat(shell): agregar layout autenticado con navegación por rol [KE20-9484]
60b5503 perf(app): importar k-components directo en código eager para reducir el bundle inicial [KE20-9484]
1614695 feat(rutas): conectar rutas públicas, shell protegido y bandeja demo [KE20-9484]
48f4684 fix(mock-backend): concordar género en mensajes de token [KE20-9484]
f24127c fix(layout): dejar espacio inferior para el botón flotante de correo demo [KE20-9484]
336ff32 feat(k-menu): mostrar ícono por defecto cuando el disparador no tiene contenido [KE20-9484]
04d0be5 docs(componentes): agregar checkbox, avatar, drawer y menú a la galería [KE20-9484]
fa36e2e docs(readme): agregar fila de la Entrega 1 [KE20-9484]
5bbb76b fix(mock-backend): validar estado de la persona en tokens, hash en tiempo constante, 422 agrupado y lista en correos demo [KE20-9484]
199d027 fix(auth): validar la sesión al arrancar y manejar 401 por petición con HttpContext [KE20-9484]
e28f3b1 fix(rutas): proteger rutas hijas y cerrar la sesión abierta al usar un enlace [KE20-9484]
0c1f161 fix(login): sanear el destino volver y quitar el aviso duplicado de sesión expirada [KE20-9484]
d7b8abf fix(auth): distinguir errores de token y conservar el formulario ante fallas transitorias [KE20-9484]
01f1162 fix(k-menu): sacar el encabezado del role menu [KE20-9484]
943c15f fix(k-drawer): emitir cerrado en todo cierre y aplicar lado en cada apertura [KE20-9484]
6f05b24 docs: documentar reglas de tokens y decisiones de sesión de la Entrega 1 [KE20-9484]
```

## Bitácora de revisión

Revisión en vivo con el preview `kore-checador` (localhost:4200). Dos vueltas: la segunda tras las correcciones del
subagente.

| #   | Paso (§10)                                             | Resultado | Observado                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Login admin y empleado                                 | ✅        | Admin entra a `/admin` (Tablero), empleado a `/checar`. Botones "Usar cuenta de …" del aviso Modo demo rellenan el formulario.                                                                                                                                          |
| 2   | Empleado abre `/admin`                                 | ✅        | Toast "No tienes permiso para entrar a esa sección." y redirección a `/checar`. Con `volver=/admin/personas` también.                                                                                                                                                   |
| 3   | Contraseña incorrecta                                  | ✅        | "Correo o contraseña incorrectos." (`role="alert"`), mismo mensaje para correo inexistente o de baja.                                                                                                                                                                   |
| 4   | Activar invitación desde la bandeja y reusar el enlace | ✅        | Validación en línea (requeridos, no coinciden, casillas). Activa, inicia sesión y muestra "Bienvenida/o". Reusar: "Esta invitación ya se usó." + ir a login. Invitación vencida: "La invitación venció. Pide una nueva." (vuelta 1 corrigió la concordancia de género). |
| 5   | Recuperar contraseña                                   | ✅        | Mismo mensaje exista o no el correo; enlace en la bandeja; contraseñas distintas marcan error; guardar lleva al login y la nueva contraseña funciona.                                                                                                                   |
| 6   | Cerrar sesión y atrás                                  | ✅        | Logout con `replaceUrl`; atrás no regresa al shell; rutas privadas mandan a `/login?volver=…`.                                                                                                                                                                          |
| —   | Vuelta 2                                               | ✅        | `volver` respetado tras login; recarga conserva la sesión validada con `GET /auth/yo`; rol alterado en `sessionStorage` se corrige con el del servidor; abrir un enlace con sesión abierta la cierra con aviso; menú de cuenta con encabezado fuera del `role="menu"`.  |
| —   | Noche / día                                            | ✅        | Ambos temas en login, shell, drawer móvil y aviso de privacidad.                                                                                                                                                                                                        |
| —   | Desktop / 375 px                                       | ✅        | Drawer de navegación en móvil; el botón flotante "Correo demo" tapaba "Usar empleado" a 375 px: corregido con espacio inferior en los layouts.                                                                                                                          |
| —   | Carga / vacío / error                                  | ✅        | "Validando invitación…"/"Validando enlace…" con card en carga; errores de token por código; falla de red con "Intentar de nuevo".                                                                                                                                       |
| —   | Teclado                                                | ✅        | Drawer: Esc cierra y el foco vuelve a "Abrir menú". k-menu: Enter abre, flechas navegan.                                                                                                                                                                                |
| —   | Consola                                                | ✅        | Sin errores.                                                                                                                                                                                                                                                            |

## Segunda opinión (subagente)

| #   | Hallazgo                                                 | Resolución                                                                                                                                                                                     |
| --- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Sesión rehidratada de `sessionStorage` sin validar       | Corregido: `provideAppInitializer` + `validarSesion()` (ADR-012).                                                                                                                              |
| 2   | Activar/restablecer con sesión abierta mezclaban cuentas | Corregido: `cerrarSesionAbiertaGuard` (ADR-013).                                                                                                                                               |
| 3   | Invitación servía con persona de baja o ya activa        | Corregido en el handler + contrato + prueba.                                                                                                                                                   |
| 4   | Bearer por `includes('/api/v1/')`                        | Corregido: prefijo de `API_URL` + prueba.                                                                                                                                                      |
| 5   | Logout con token vencido navegaba dos veces              | Corregido: `OMITIR_401_GLOBAL` por petición (ADR-014).                                                                                                                                         |
| 6   | 401 perdía la ruta y se repetía                          | Corregido: `volver` y un solo aviso por sesión + prueba.                                                                                                                                       |
| 7   | Sin `canActivateChild`                                   | Corregido.                                                                                                                                                                                     |
| 8   | Todo error de token pedía invitación nueva               | Corregido: por `codigo`; fallas 5xx/red conservan el formulario.                                                                                                                               |
| 9   | Sin `anchorScrolling`                                    | Corregido.                                                                                                                                                                                     |
| 10  | Validación ad hoc de `volver`                            | Corregido: `rutaSegura()` con pruebas.                                                                                                                                                         |
| 11  | Canal lateral de tiempo en login                         | Corregido: hash siempre; contrato pide rate limit.                                                                                                                                             |
| 12  | Recuperación reemplazada decía "ya se usó"               | Corregido: `TOKEN_REEMPLAZADO`.                                                                                                                                                                |
| 13  | 422 de un campo a la vez                                 | Corregido: todos los `detalles` juntos.                                                                                                                                                        |
| 14  | `/demo/correos` sin formato de lista                     | Corregido: `Lista<CorreoSimulado>`.                                                                                                                                                            |
| 15  | Encabezado dentro de `role="menu"`                       | Corregido: fuera del menú.                                                                                                                                                                     |
| 16  | `k-drawer`: `lado` no reactivo, `cerrado` incompleto     | Corregido + prueba.                                                                                                                                                                            |
| 17  | Textos                                                   | Corregido: "Usar cuenta de …", "la administración de tu empresa", sin banner duplicado.                                                                                                        |
| 18  | Pruebas faltantes                                        | Agregadas: interceptores, `sinSesionGuard`, `cerrarSesionAbiertaGuard`, `rutaSegura`, recuperar sin correo, cancelada, reemplazada, 422 agrupado, token alterado, drawer. 74 pruebas en verde. |

Juicio: todos los hallazgos resueltos en una vuelta; la revisión en vivo de la vuelta 2 no encontró regresiones.
Auto-aprobada.

## Decisiones propias

ADR-012 a ADR-016 en `docs/decisiones.md`.

## Pendientes

- Recargar la página regresa el mock a la semilla (por diseño del demo): una cuenta activada o una contraseña cambiada
  se pierden al recargar.
