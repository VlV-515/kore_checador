# Contrato de la API — Kore Checador v1

Este documento es lo que implementará el backend Go de la Fase 2. En la Fase 1 lo cumple el backend simulado
(`src/app/mock-backend/`): cada handler de ahí es la referencia ejecutable de un endpoint.

> La Fase 2 solo quita el interceptor mock y cambia `apiUrl`. Ningún componente, service ni modelo cambia.

## Convenciones

| Tema               | Regla                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Base               | `${apiUrl}/api/v1`                                                                                           |
| Formato            | JSON, llaves en **camelCase**                                                                                |
| Fechas             | String ISO-8601 en **UTC** (`2026-12-04T15:02:11.000Z`). La UI convierte a `America/Mexico_City`.            |
| Auth               | `Authorization: Bearer <token>` en todo salvo los endpoints marcados como públicos                           |
| Listas             | `{ items: T[], total: number, pagina: number, tamanoPagina: number }`; query `pagina` (1..n), `tamanoPagina` |
| Errores            | Status HTTP real + cuerpo `ApiError`                                                                         |
| Reglas de servidor | Hora, IP, user-agent, validaciones, permisos, hash, tokens y bitácora se resuelven **en el servidor**        |

### `ApiError`

```json
{
  "codigo": "SECUENCIA_INVALIDA",
  "mensaje": "No puedes registrar SALIDA sin una ENTRADA.",
  "detalles": { "tipo": "..." }
}
```

| Status | Uso                                                               |
| ------ | ----------------------------------------------------------------- |
| 400    | Request mal formado                                               |
| 401    | Sin token, token inválido o expirado (`SESION_EXPIRADA`)          |
| 403    | Rol sin permiso (`SIN_PERMISO`)                                   |
| 404    | Recurso inexistente (`NO_ENCONTRADO`)                             |
| 405    | Método no soportado en una ruta existente (`METODO_NO_PERMITIDO`) |
| 409    | Conflicto de estado (secuencia de checadas, duplicados)           |
| 422    | Validación de campos (`VALIDACION`, con `detalles` por campo)     |
| 500    | Error inesperado (`ERROR_INTERNO`)                                |

## Endpoints

### `GET /api/v1/salud` — prueba de vida

- **Rol:** público.
- **Request:** sin cuerpo.
- **Response 200:**
  ```json
  { "estado": "ok", "version": "1.0.0", "modo": "mock", "ts": "2026-12-04T15:02:11.000Z" }
  ```
- **Errores:** ninguno esperado.
- **Reglas:** `ts` es la hora del servidor; `modo` es `mock` en la Fase 1 y `servidor` en la Fase 2.

---

## Autenticación (Entrega 1)

El cliente valida la sesión guardada al arrancar con `GET /auth/yo`; un 401 ahí cierra la sesión local.

Contraseñas: mínimo 10 caracteres. El servidor guarda solo el hash (en el mock, SHA-256 de `${personaId}:${contrasena}`;
el back Go debe usar un KDF lento como bcrypt o argon2id). Token de sesión: JWT con `sub` (id de persona), `rol` y
`exp` (8 h).

### `POST /api/v1/auth/login`

- **Rol:** público.
- **Request:** `{ "correo": "admin@demo.kore.test", "contrasena": "…" }`
- **Response 200:** `{ "token": "<jwt>", "persona": Persona }`
- **Errores:** 401 `CREDENCIALES_INVALIDAS` — "Correo o contraseña incorrectos."
- **Reglas:** el mismo error y mensaje si el correo no existe, la contraseña no coincide, la persona está de `baja`
  o aún es `invitado` (no revela si el correo existe). El hash se calcula siempre, exista o no el correo, para que el
  tiempo de respuesta tampoco lo revele; el back Go debe además limitar intentos por IP y por correo (rate limit).
  Bitácora: `login` o `login.fallido` (solo si el correo existe).

### `GET /api/v1/auth/yo`

- **Rol:** cualquier sesión. **Response 200:** `Persona`. **Errores:** 401 `SESION_EXPIRADA`.

### `POST /api/v1/auth/logout`

- **Rol:** cualquier sesión. **Response 204.** Bitácora: `logout`.

### `GET /api/v1/auth/invitaciones/:token`

- **Rol:** público.
- **Response 200:** `{ "nombre", "correo", "areaNombre", "expiraEn" }`
- **Errores:** 404 `TOKEN_INVALIDO`; 409 `TOKEN_USADO` (también si la persona ya está `activo`), `TOKEN_VENCIDO`
  (más de 72 h) o `TOKEN_CANCELADO` (invitación cancelada o persona dada de `baja`).
- **Reglas:** la invitación solo sirve mientras la persona siga `invitado`.

### `POST /api/v1/auth/activar`

- **Rol:** público (con token de invitación).
- **Request:** `{ "token", "contrasena", "aceptaAviso": true, "aceptaAcuerdo": true }`
- **Response 200:** `{ "token": "<jwt>", "persona": Persona }` (queda con sesión iniciada).
- **Errores:** los del token (404/409); 422 `VALIDACION` con **todos** los campos inválidos a la vez en `detalles`
  (`contrasena`, `aceptaAviso`, `aceptaAcuerdo`).
- **Reglas:** token de un solo uso. La persona pasa a `activo` y se guardan `activadaEn`, `avisoAceptadoEn` y
  `acuerdoAceptadoEn` (aceptación del aviso de privacidad y del acuerdo de registro de jornada). La invitación queda
  `usada`. Bitácora: `invitacion.aceptada`, `persona.activada`, `login`.

### `POST /api/v1/auth/recuperar`

- **Rol:** público. **Request:** `{ "correo" }`. **Response 204 siempre.**
- **Reglas:** si el correo es de una persona `activo`, se genera un token de un solo uso con vigencia de 1 h y se envía
  por correo; los enlaces anteriores sin usar de esa persona quedan reemplazados (`TOKEN_REEMPLAZADO`). La respuesta no revela si el correo existe.
  Bitácora: `recuperacion.solicitada`.

### `GET /api/v1/auth/recuperaciones/:token`

- **Rol:** público. **Response 204** si el token sirve. **Errores:** 404 `TOKEN_INVALIDO` (incluye persona que ya no
  está `activo`); 409 `TOKEN_USADO`, `TOKEN_VENCIDO` (más de 1 h) o `TOKEN_REEMPLAZADO` (se pidió un enlace más reciente).

### `POST /api/v1/auth/restablecer`

- **Rol:** público. **Request:** `{ "token", "contrasena" }`. **Response 204.**
- **Errores:** los del token; 422 `VALIDACION` (`detalles.contrasena`).
- **Reglas:** token de un solo uso. Bitácora: `contrasena.restablecida`.

## Checadas (Entrega 2)

Registro **append-only**: no hay endpoints para editar ni borrar. La secuencia válida es
fuera → `ENTRADA` → (`INICIO_COMIDA` → `FIN_COMIDA`)* → `SALIDA` → fuera.

`Checada`: `{ id, personaId, tipo, ts, ip, userAgent, origen: "web"|"slack", hash, hashPrev, corrigeA? }`.

- **Hash:** `hash = SHA-256(JSON canónico { personaId, tipo, ts, ip, userAgent, origen, corrigeA, hashPrev })`, en
  hexadecimal minúscula. JSON canónico = llaves en orden alfabético, sin espacios, UTF-8 sin normalizar, `corrigeA`
  ausente se escribe `null`, `ts` con milisegundos y `Z`, y **sin escape HTML** (en Go: `json.Encoder` con
  `SetEscapeHTML(false)` y sin el salto de línea final). La cadena es **por persona** en orden de inserción; la
  primera checada usa `hashPrev` = 64 ceros.
- **Vector de referencia:** `{"corrigeA":null,"hashPrev":"000…000","ip":"203.0.113.10","origen":"web","personaId":"p-003","tipo":"ENTRADA","ts":"2026-12-04T15:02:11.000Z","userAgent":"Mozilla/5.0 <prueba> & \"comillas\""}`
  → `a05cac769ab0ed0aca0d837f48af776922a513686ef0e707e15341d0bf76545d` (prueba en `checadas.handler.spec.ts`).
- **Horas:** de `ENTRADA` a `SALIDA` menos la comida; una jornada que cruza medianoche cuenta para el día de su
  `ENTRADA` (hora de México).

### `GET /api/v1/checadas/hoy`

- **Rol:** cualquier sesión (la persona del token).
- **Response 200:** `JornadaHoy`
  ```json
  {
    "estado": "en_jornada",
    "permitidas": ["INICIO_COMIDA", "SALIDA"],
    "checadas": [Checada],
    "minutosTrabajados": 125,
    "minutosComida": 0,
    "ahora": "2026-12-04T17:05:00.000Z"
  }
  ```
- **Reglas:** `estado` sale de la última checada (`fuera`, `en_jornada`, `en_comida`). `checadas` trae las jornadas
  que empezaron hoy (hora de México), la jornada abierta aunque haya empezado otro día y la que terminó hoy. Una
  `ENTRADA` con la jornada anterior sin `SALIDA` deja esa jornada como incompleta (no suma horas hasta corregirla). `ahora` es la hora del
  servidor: el cliente la usa para su reloj.

### `POST /api/v1/checadas`

- **Rol:** cualquier sesión. **Request:** `{ "tipo": "ENTRADA" }` (solo el tipo).
- **Response 201:** `Checada`.
- **Errores:** 409 `SECUENCIA_INVALIDA` con `detalles.estado` y `detalles.permitidas` (separadas por coma);
  422 `VALIDACION` si `tipo` no es válido.
- **Reglas:** `ts`, `ip`, `userAgent`, `origen` y `hash` los asigna el servidor (nunca se aceptan del cliente).
  `ts` es monótono por persona: nunca anterior a su última checada. Validar el estado, encadenar y guardar es
  **atómico por persona** (en Go: transacción con bloqueo por persona y `UNIQUE(persona_id, hash_prev)`), así dos
  peticiones simultáneas no bifurcan la cadena: una pasa y la otra recibe 409. Bitácora: `checada.registrada`.

### `GET /api/v1/checadas/:id`

- **Rol:** el dueño o `admin`. **Response 200:** `Checada`. **Errores:** 404 `NO_ENCONTRADO` (también si es de otra
  persona, para no revelar ids).

## Registro semanal y solicitudes (Entrega 3)

La semana va de lunes a domingo (hora de México) y se identifica con la fecha de su lunes (`YYYY-MM-DD`). Las horas
se calculan solo con checadas **vigentes**: si una checada tiene una corrección (otra checada con `corrigeA` = su id),
cuenta la corrección y el original se conserva intacto. Los límites salen de `Configuracion`
(`limiteSemanalHoras`, `alertaJornadaHoras`).

`DiaRegistro`: `{ fecha, checadas: [Checada], minutosTrabajados, minutosComida, incompleta, abierta, abiertaVencida }`.

- `incompleta`: hubo una `ENTRADA` nueva sin `SALIDA` previa; esa jornada completa no suma horas (aunque haya tenido
  comida) hasta que se apruebe una corrección.
- `abierta`: la jornada sigue sin `SALIDA`. Suma hasta "ahora" mientras no pase de `alertaJornadaHoras` desde su
  `ENTRADA`; después `abiertaVencida` = `true` y no suma (se asume olvidada hasta registrar la salida o aprobar una
  corrección).

### `GET /api/v1/registro/semanas/:lunes`

- **Rol:** cualquier sesión (la persona del token).
- **Response 200:** `SemanaRegistro`
  ```json
  {
    "semana": "2026-11-23",
    "dias": [DiaRegistro × 7],
    "minutosTotales": 2418,
    "limiteMinutos": 2760,
    "cerrada": true,
    "confirmacion": null,
    "solicitudesPendientes": 0,
    "puedeConfirmar": true
  }
  ```
  Si no se puede confirmar, `puedeConfirmar` = `false` y `motivoNoConfirmable` es, en este orden de prioridad:
  `YA_CONFIRMADA`, `SEMANA_EN_CURSO`, `JORNADA_ABIERTA` (hay una jornada abierta que aún no pasa de
  `alertaJornadaHoras`, p. ej. un turno del domingo que sigue el lunes) o `SOLICITUDES_PENDIENTES`.
- **Errores:** 422 `VALIDACION` (`detalles.lunes`) si la fecha no es un lunes válido.
- **Reglas:** `cerrada` = ya terminó el domingo. `solicitudesPendientes` cuenta las solicitudes pendientes de la
  persona que **afectan** esa semana, con la regla de la jornada: si corrige una checada (`checadaId`), cuenta la
  semana de la jornada de esa checada; si no, una `ENTRADA` cuenta en su día y cualquier otro tipo en el de la última
  `ENTRADA` vigente de las 24 h previas (o en su propio día si no hay). Así, corregir la `SALIDA` del lunes 00:30 de
  un turno que empezó el domingo bloquea la semana del domingo. Los días `incompleta` o `abiertaVencida` no bloquean
  la confirmación: la UI avisa antes de confirmar.

### `POST /api/v1/registro/semanas/:lunes/confirmacion`

- **Rol:** cualquier sesión. **Request:** sin cuerpo.
- **Response 201:** `ConfirmacionSemana` `{ id, personaId, semana, confirmadaEn, minutosTotales }`.
- **Errores:** 409 con `codigo` = el motivo (`YA_CONFIRMADA`, `SEMANA_EN_CURSO`, `JORNADA_ABIERTA`,
  `SOLICITUDES_PENDIENTES`); 422 como
  en el GET.
- **Reglas:** `confirmadaEn` es la hora del servidor; `minutosTotales` es una foto del total al confirmar (si después
  se aprueba una corrección de esa semana, la confirmación no cambia). Bitácora: `semana.confirmada`.

`Solicitud`: `{ id, personaId, tipo, ts, motivo, estado: "pendiente"|"aprobada"|"rechazada", creadaEn, checadaId?,
resueltaEn?, resueltaPor?, comentario?, checadaCreadaId? }`.

### `GET /api/v1/solicitudes`

- **Rol:** `empleado` ve solo las suyas; `admin` ve todas.
- **Query:** `estado` (opcional; otro valor da 422 `VALIDACION` con `detalles.estado`), `personaId` (solo admin; a un
  empleado se le ignora), `pagina` (1), `tamanoPagina` (20, máx. 100).
- **Response 200:** `Lista<Solicitud>`, más reciente primero (`creadaEn`).

### `POST /api/v1/solicitudes`

- **Rol:** cualquier sesión. **Request:** `{ "tipo": "SALIDA", "ts": "2026-11-26T00:30:00.000Z", "motivo": "…", "checadaId"?: "…" }`.
- **Response 201:** `Solicitud` con `estado` = `pendiente`.
- **Errores:**
  - 422 `VALIDACION` con `detalles` por campo: `tipo` (no válido, o distinto del tipo de la checada que se corrige),
    `ts` (falta, es futura o es anterior a `retencionAnios`), `motivo` (mínimo 10 caracteres sin contar espacios de
    los extremos), `checadaId` (no existe, es de otra persona o ya fue corregida).
  - 409 `SOLICITUD_DUPLICADA` si ya hay una solicitud pendiente para esa `checadaId`.
- **Reglas:** nunca modifica checadas; si se aprueba (Entrega 6) se crea una checada nueva con `corrigeA` =
  `checadaId`. Bitácora: `solicitud.creada`.

## Áreas y tablero (Entrega 4)

### `GET /api/v1/areas`

- **Rol:** cualquier sesión.
- **Response 200:** `Lista<Area>` (`{ id, clave, nombre, activa, personas? }`) ordenada por nombre, en una sola página
  (catálogo corto). Incluye las inactivas; los filtros de la UI solo ofrecen las activas. `personas` (activas o
  invitadas en el área) solo viene para `admin` (desde la Entrega 5).

### `GET /api/v1/tablero`

- **Rol:** `admin` (403 `SIN_PERMISO` para empleados).
- **Query:** `areaId` (opcional; un área que no existe da 422 `VALIDACION` con `detalles.areaId`).
- **Response 200:** `Tablero`
  ```json
  {
    "ahora": "2026-12-05T05:20:00.000Z",
    "semana": "2026-11-30",
    "areaId": null,
    "limiteMinutos": 2760,
    "alertaJornadaHoras": 12,
    "kpis": {
      "personas": 22, "enJornada": 2, "enComida": 0, "fuera": 19, "jornadasSinSalida": 1, "asistieronHoy": 20,
      "minutosHoy": 8936, "minutosSemana": 48683, "sobreLimite": 1,
      "solicitudesPendientes": 4, "semanaAnteriorSinConfirmar": 14
    },
    "personas": [PersonaTablero],
    "alertas": [AlertaTablero]
  }
  ```
  `PersonaTablero`: `{ id, nombre, areaId, estado, desde?, minutosHoy, minutosSemana, jornadaVencida }`.
  `AlertaTablero`: `{ id, tipo, personaId, nombre, mensaje, desde? }` con `tipo` = `JORNADA_LARGA` | `SOBRE_LIMITE` |
  `SOLICITUD_PENDIENTE` | `SEMANA_SIN_CONFIRMAR`.
- **Reglas:**
  - `areaId` siempre viene: el área pedida o `null` sin filtro.
  - Solo personas `activo` (del área si hay filtro); el filtro afecta personas, KPIs y alertas.
  - `estado` sale de la última checada **vigente** (mismas reglas que `GET /checadas/hoy`); `desde` es su hora.
  - `minutosHoy` = horas del día de hoy y `minutosSemana` = `minutosTotales` de la semana en curso, ambos calculados
    igual que `GET /registro/semanas/:lunes` (los conteos cuadran con Mi registro).
  - `jornadaVencida` = la jornada abierta lleva más de `alertaJornadaHoras`. Esas personas no cuentan en `enJornada`
    ni `enComida` sino en `jornadasSinSalida`: `enJornada + enComida + fuera + jornadasSinSalida = personas`.
  - `asistieronHoy` = personas con una `ENTRADA` vigente hoy (hora de México) o con una jornada en curso no vencida
    (p. ej. un turno nocturno que empezó ayer). Las horas de ese turno cuentan en el día de su `ENTRADA`, como en Mi
    registro; Checar, en cambio, muestra la jornada en curso completa.
  - Alertas, con los umbrales de `Configuracion`: `JORNADA_LARGA` si la jornada abierta lleva más de
    `alertaJornadaHoras` (aunque haya empezado la semana anterior); `SOBRE_LIMITE` si la semana pasa de
    `limiteSemanalHoras`; `SOLICITUD_PENDIENTE` (una por persona, con el conteo); `SEMANA_SIN_CONFIRMAR` si
    `alertaSemanaSinConfirmar` está activa y la persona, activa desde antes del lunes de la semana anterior, no la
    confirmó. Orden:
    jornada larga, límite, solicitudes, confirmaciones; luego por nombre.

## Personas y áreas (Entrega 5)

Todos los endpoints de esta sección son solo para `admin` (403 `SIN_PERMISO` para empleados) y dejan rastro en la
bitácora (`db.registrar(actor, accion, entidad, id, antes?, despues?)`). Una persona nunca se borra: la baja conserva
checadas, solicitudes y confirmaciones.

`PersonaAdmin` = `Persona` + `invitacion?` (`{ id, estado: 'pendiente' | 'vencida', creadaEn, expiraEn }`, solo para
personas `invitado`).

### `GET /api/v1/personas`

- **Query:** `busqueda` (nombre o correo, sin distinguir mayúsculas ni acentos), `areaId`, `rol` (`empleado` |
  `admin`), `estado` (`invitado` | `activo` | `baja`), `orden` (`nombre` | `area` | `creadaEn`; con `-` al inicio,
  descendente; por defecto `nombre`), `pagina`, `tamanoPagina` (por defecto 20, máximo 100).
- **Response 200:** `Lista<PersonaAdmin>`.
- **Errores:** 422 `VALIDACION` con `detalles` por filtro inválido (área inexistente, rol, estado u orden desconocido).

### `POST /api/v1/personas` — invitar

- **Body:** `InvitarPersonaRequest` `{ nombre, correo, rol, areaId }`.
- **Response 201:** `PersonaAdmin` en estado `invitado` con su invitación pendiente.
- **Reglas:**
  - El correo se guarda en minúsculas y es único: 409 `CORREO_DUPLICADO` con `detalles.correo`.
  - Excepción: si el correo es de una persona en `baja` que **nunca activó** su cuenta (invitación cancelada), se
    reutiliza ese registro (`persona.reinvitada` en la bitácora) en lugar de crear otro.
  - Crea la invitación (vigencia 72 h) y un token de un solo uso, deja sin efecto los enlaces anteriores y envía el
    correo de invitación. Bitácora: `invitacion.creada` con el id de la invitación como `entidadId` y `personaId` en
    `despues`.
- **Errores:** 422 `VALIDACION` (`nombre` fuera de 3 a 120 caracteres, correo inválido, rol desconocido, área inexistente o
  inactiva), 409 `CORREO_DUPLICADO`.

### `PATCH /api/v1/personas/:id`

- **Body:** `ActualizarPersonaRequest` `{ rol?, areaId? }` (nombre y correo no cambian).
- **Response 200:** `PersonaAdmin`. Bitácora: `persona.actualizada` con `antes` y `despues` (solo si algo cambió).
- **Reglas:** el área se valida (existente y activa) solo si cambia. Si la persona está `invitado`, la invitación
  pendiente se actualiza con el rol y el área nuevos. Cambiar el rol invalida las sesiones abiertas de esa persona
  (el token lleva el rol): su siguiente petición da 401 y vuelve a iniciar sesión.
- **Errores:** 404 `NO_ENCONTRADO`, 409 `PERSONA_DE_BAJA`, 409 `AUTO_ROL` (el admin no cambia su propio rol), 422
  `VALIDACION` (rol desconocido, área inexistente o inactiva).

### `POST /api/v1/personas/:id/baja`

- **Response 200:** `PersonaAdmin` en `baja` con `bajaEn`. Su sesión deja de valer de inmediato (cualquier petición da 401) y el login responde como credenciales incorrectas. Bitácora: `persona.baja`.
- **Errores:** 409 `AUTO_BAJA` (el admin no se da de baja a sí mismo), 409 `NO_ACTIVO` (una persona `invitado` se
  cancela, no se da de baja), 409 `YA_DE_BAJA`.

### `POST /api/v1/personas/:id/invitacion` — reenviar

- **Response 200:** `PersonaAdmin` con la nueva invitación (72 h desde ahora). El enlace anterior deja de funcionar y se
  envía un correo nuevo. Bitácora: `invitacion.reenviada` (id de la invitación nueva).
- **Errores:** 409 `NO_INVITADO` si la persona no está `invitado`.

### `DELETE /api/v1/personas/:id/invitacion` — cancelar

- **Response 204.** La invitación queda `cancelada` y la persona pasa a `baja` (el enlace deja de funcionar). El correo
  se puede volver a invitar. Bitácora: `invitacion.cancelada` por cada invitación (con su id) y `persona.baja`.
- **Errores:** 409 `NO_INVITADO`.

### `POST /api/v1/areas`

- **Body:** `CrearAreaRequest` `{ clave, nombre }`. `clave`: 2 a 6 letras, se guarda en mayúsculas y no cambia después;
  `nombre`: 2 a 60 caracteres.
- **Response 201:** `Area` activa. Bitácora: `area.creada`.
- **Errores:** 422 `VALIDACION`, 409 `CLAVE_DUPLICADA` con `detalles.clave`.

### `PATCH /api/v1/areas/:id`

- **Body:** `ActualizarAreaRequest` `{ nombre?, activa? }`.
- **Response 200:** `Area`. Bitácora: `area.actualizada` con `antes` y `despues`.
- **Reglas:** un área no se borra (la usan checadas y registros). Solo se desactiva si no tiene personas `activo` ni
  `invitado`: si no, 409 `AREA_CON_PERSONAS`. Un área inactiva no se ofrece al invitar ni al cambiar de área.
- **Errores:** 404 `NO_ENCONTRADO`, 422 `VALIDACION`, 409 `AREA_CON_PERSONAS`.

## Solicitudes admin, registros y export (Entrega 6)

Solo para `admin` (403 `SIN_PERMISO` para empleados). Resolver una solicitud **nunca** modifica la checada original.

### `POST /api/v1/solicitudes/:id/aprobar`

- **Body:** `ResolverSolicitudRequest` `{ comentario? }` (opcional, máximo 500 caracteres).
- **Response 200:** `Solicitud` en `aprobada` con `resueltaPor`, `resueltaEn`, `comentario?` y `checadaCreadaId`.
- **Reglas:**
  - Se permite aunque la semana ya esté confirmada: la confirmación conserva sus horas y Registros marca la diferencia
    (ADR-035).
  - Crea una checada nueva con el `tipo` y el `ts` propuestos, `origen: 'web'`, la IP y el user-agent del admin que
    aprueba, y `corrigeA` = la checada corregida (si la solicitud es de corrección). Se agrega al final de la cadena de
    hashes de la persona, así que la cadena sigue verificando. La original se conserva y deja de contar (`vigentes()`).
  - No valida la secuencia del día: el admin decide (ADR-032).
  - Se resuelve dentro de la misma cola por persona que `POST /checadas`, para no romper la cadena con peticiones
    simultáneas.
  - Bitácora: `checada.corregida` (la checada nueva) y `solicitud.aprobada` (con `antes` y `despues`).
- **Errores:** 404 `NO_ENCONTRADO`, 409 `SOLICITUD_RESUELTA`, 409 `CHECADA_YA_CORREGIDA` (otra solicitud ya corrigió
  esa checada), 422 `VALIDACION` (`detalles.comentario`).

### `POST /api/v1/solicitudes/:id/rechazar`

- **Body:** `ResolverSolicitudRequest` `{ comentario }`: obligatorio, 5 a 500 caracteres (la persona necesita saber por qué).
- **Response 200:** `Solicitud` en `rechazada`. Bitácora: `solicitud.rechazada`.
- **Reglas:** comparte la cola por persona con aprobar: si llegan las dos a la vez, gana la primera y la otra recibe
  409 `SOLICITUD_RESUELTA`.
- **Errores:** 404 `NO_ENCONTRADO`, 409 `SOLICITUD_RESUELTA`, 422 `VALIDACION` (`detalles.comentario`).

### `GET /api/v1/registros`

- **Query:** `desde` y `hasta` (obligatorios, `YYYY-MM-DD` en hora de México, `desde <= hasta`, máximo 93 días),
  `personaId?`, `areaId?`.
- **Response 200:** `RegistrosPeriodo` `{ desde, hasta, generadoEn, personas: RegistroPersona[] }`. Cada
  `RegistroPersona` trae `personaId, nombre, correo, areaId, areaNombre, estado, minutosTotales`, `dias` (horas por día,
  misma regla que el registro semanal), `checadas` (todas, incluidas las reemplazadas, como `ChecadaRegistro` con
  `corregidaPor?` y `solicitudId?`), `semanas` (lunes del periodo con `confirmadaEn?`, `minutosConfirmados?` y, si está confirmada, `minutosActuales?`:
  si difieren, una corrección aprobada cambió la semana después de confirmarla; ADR-035) y
  `solicitudes` del periodo.
- **Reglas:**
  - Nunca incluye personas `invitado` (con su `personaId`, la lista sale vacía). Sin `personaId`: personas `activo` y,
    de `baja`, solo las que tienen checadas en el periodo; con `personaId` de una `baja`, sale aunque no tenga checadas.
    Orden por nombre.
  - Las horas de una jornada cuentan en el día de su ENTRADA (igual que Mi registro), pero `checadas` trae las del
    periodo por su propio `ts`: la salida de una jornada que cruza la medianoche del último día queda fuera de
    `checadas` aunque sus horas cuenten.
- **Errores:** 422 `VALIDACION` con `detalles` (`desde`, `hasta`, `personaId`, `areaId`).

### Exportación (cliente)

Se genera en el navegador a partir de `GET /registros`; no hay endpoint de export.

- **CSV** (`registros-<desde>_<hasta>.csv`): UTF-8 con BOM, coma, fin de línea CRLF, comillas RFC 4180. Una fila por
  checada: `Nombre, Correo, Área, Fecha, Hora, Tipo, Horas del día, Origen, IP, Corrección, Semana confirmada`. Fecha y
  hora en `America/Mexico_City`. Una celda que empieza con `=`, `+`, `-`, `@`, tab o retorno lleva `'` al inicio (ADR-033).
- **PDF** (`registros-<desde>_<hasta>.pdf`): carta horizontal, una sección por persona con su tabla de días y checadas,
  generado sin dependencias (ADR-030).

## Bitácora y configuración (Entrega 7)

Solo para `admin` (403 `SIN_PERMISO` para empleados).

### `GET /api/v1/bitacora`

- **Query:** `actorId`, `entidad` (`sesion` | `persona` | `invitacion` | `checada` | `solicitud` | `confirmacionSemana` |
  `area` | `configuracion`), `entidadId`, `accion`, `desde` y `hasta` (`YYYY-MM-DD` en hora de México, ambos
  incluidos, opcionales), `pagina`, `tamanoPagina` (por defecto 20, máximo 100).
- **Response 200:** `Lista<BitacoraEntrada>` de la más reciente a la más antigua. `BitacoraEntrada` = `Bitacora` +
  `actorNombre` (`null` si la acción no tiene actor).
- **Reglas:** la bitácora es de solo agregar: no hay endpoints para editar ni borrar entradas. Acciones registradas:
  `login`, `login.fallido`, `logout`, `recuperacion.solicitada`, `contrasena.restablecida`, `invitacion.creada`,
  `invitacion.reenviada`, `invitacion.cancelada`, `invitacion.aceptada`, `persona.activada`, `persona.actualizada`,
  `persona.reinvitada`, `persona.baja`, `checada.registrada`, `checada.corregida`, `solicitud.creada`,
  `solicitud.aprobada`, `solicitud.rechazada`, `semana.confirmada`, `area.creada`, `area.actualizada`,
  `configuracion.actualizada` e `integridad.verificada`.
- **Errores:** 422 `VALIDACION` con `detalles` (`actorId` inexistente, `entidad` desconocida, fechas inválidas o
  `hasta` anterior a `desde`).

### `POST /api/v1/bitacora/verificacion`

- **Body:** vacío.
- **Response 200:** `VerificacionIntegridad` `{ verificadaEn, ok, personas, checadas, rotas: ChecadaRota[] }`.
  `ChecadaRota` = `{ personaId, nombre, checadaId, ts, posicion, motivo }`, una por persona con la cadena rota: su
  **primera** checada rota. `motivo`: `enlace` (su `hashPrev` no es el `hash` de la anterior) o `hash` (sus datos ya no
  producen su `hash`).
- **Reglas:** recalcula `SHA-256(JSON canónico)` de cada checada en orden de inserción, persona por persona. Bitácora:
  `integridad.verificada` con `{ ok, personas, checadas, rotas: [checadaId…] }`.

### `GET /api/v1/configuracion`

- **Response 200:** `Configuracion` `{ limiteSemanalHoras, alertaJornadaHoras, alertaSemanaSinConfirmar, retencionAnios }`.

### `PUT /api/v1/configuracion`

- **Body:** `Configuracion` completa.
- **Response 200:** `Configuracion` guardada.
- **Reglas:**
  - Enteros: `limiteSemanalHoras` 1 a 48, `alertaJornadaHoras` 1 a 24, `retencionAnios` 2 a 10;
    `alertaSemanaSinConfirmar` booleano (`RANGOS_CONFIGURACION`).
  - El tablero, Mi registro, registros y solicitudes leen la configuración en cada petición: las alertas y los
    cálculos usan los valores nuevos de inmediato.
  - Bitácora: `configuracion.actualizada` con solo los campos que cambiaron en `antes` y `despues`; sin cambios no se
    registra nada.
- **Errores:** 422 `VALIDACION` con `detalles` por campo.

## Slack (Entrega 8)

### `POST /api/v1/slack/comandos` — comando `/checar`

- **Rol:** cualquier persona activa con sesión. En la Fase 2 lo llama la app de Slack: el servidor verifica la firma
  de Slack y resuelve la persona por el usuario de Slack vinculado; en el mock la sesión hace de ese vínculo.
- **Request:** `ComandoSlackRequest` `{ "texto": "/checar entrada" }` (1 a 200 caracteres; mayúsculas y espacios
  extra se ignoran).
- **Comandos:** `/checar entrada`, `/checar salida`, `/checar comida` (inicio o fin según el estado actual),
  `/checar estado`. `/checar` solo responde el estado más la ayuda.
- **Response 200:** siempre 200 con un mensaje efímero (solo lo ve quien escribió), como lo espera Slack:
  ```json
  {
    "tipo": "ok",
    "texto": "Entrada registrada a las 08:26. Hoy llevas 0 min.",
    "ts": "2026-12-05T14:26:03.000Z",
    "estado": "en_jornada",
    "checada": { "id": "chk-…", "tipo": "ENTRADA", "origen": "slack", "...": "Checada completa" }
  }
  ```
  - `tipo`: `ok` (registró una checada; trae `checada`), `info` (estado) o `error` (comando desconocido u opción
    inválida, con la ayuda; o secuencia inválida, con el mismo mensaje del 409 de `POST /checadas`).
  - `estado`: `EstadoJornada` después del comando.
- **Errores:** 401 sin sesión; 422 `VALIDACION` si `texto` falta, está vacío o pasa de 200 caracteres.
- **Reglas:** registra con `origen: "slack"` y las mismas reglas que `POST /checadas` (hora, IP y user-agent del
  servidor, secuencia válida, hash encadenado, bitácora `checada.registrada`), serializado por persona con la web.

---

## Solo demo (no implementar en la Fase 2)

### `GET /api/v1/demo/correos`

- Bandeja de correo simulada: `Lista<CorreoSimulado>` (`id`, `tipo`, `para`, `asunto`, `cuerpo`, `enlace`,
  `enviadoEn`), más reciente primero, en una sola página. En la Fase 2 los correos se envían de verdad y este endpoint desaparece.

### `POST /api/v1/demo/checadas/alterar`

- Requiere sesión. **Body** opcional `{ checadaId }`; sin él, una checada a media cadena de la empleada demo.
- Suma 7 minutos al `ts` de la checada **sin** recalcular su hash ni registrar nada en la bitácora: simula que alguien
  editó la base directamente, para que `POST /bitacora/verificacion` lo detecte.
- **Response 200:** `AlteracionDemo` `{ checadaId, personaId, nombre, tsAntes, tsDespues }`. 404 si `checadaId` no
  existe; 409 `SIN_CHECADAS` si no hay checadas que alterar. Los endpoints `/demo/*` solo existen con
  `environment.demo`.

### Barra de demo (sin endpoint propio)

- **Cambiar de usuario:** cierra la sesión local y llama a `POST /auth/login` con el usuario demo elegido.
- **Reiniciar demo:** recarga la app; la base en memoria se vuelve a sembrar (no hay endpoint de reset).
- **Simular Slack:** usa `POST /slack/comandos`. **Simular correos:** `GET /demo/correos`. **Alterar una checada:**
  `POST /demo/checadas/alterar`.
