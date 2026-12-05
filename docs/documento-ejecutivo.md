# Kore Checador — documento ejecutivo

> Para quien decide: qué es, por qué conviene, cómo protege el registro y qué falta para usarlo en producción.
> Demo en vivo: https://vlv-515.github.io/kore_checador/ · Guion de 10 minutos: [guion-presentacion.md](guion-presentacion.md)

## 1. Resumen en una página

- **Qué es:** un checador web para registrar entrada, comida y salida desde el navegador o desde Slack, pensado para
  equipos **remotos y con horario flexible**.
- **Por qué:** desde 2027 la Ley Federal del Trabajo (art. 132 fr. XXXIV) obliga a llevar un **registro electrónico
  de la jornada** que la autoridad pueda consultar. Un reloj en la pared no sirve si el equipo trabaja desde casa.
- **Qué lo hace confiable:** la hora la pone el servidor, cada checada queda **sellada y encadenada** con la anterior
  (SHA-256) y nadie puede editarla ni borrarla. Las correcciones se piden con motivo, las aprueba administración y
  quedan como un registro nuevo: el original sigue visible. Todo cambio queda en una **bitácora** que tampoco se edita.
- **Qué ve cada quien:** la persona ve y **confirma su semana**; administración ve quién está trabajando, alertas,
  solicitudes, reportes (Excel y PDF) y puede **verificar con un botón** que nada se alteró.
- **Estado:** la **Fase 1 está terminada**: la aplicación completa funciona como demo pública con datos ficticios y
  un backend simulado que ya define la API. La **Fase 2** conecta un servidor real (Go + Postgres), correos reales y
  la app de Slack. Las pantallas no cambian.

## 2. El problema

| Hoy                                                                 | Con Kore Checador                                                         |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Horarios en hojas de cálculo o mensajes: se pueden editar sin rastro | Cada checada es inalterable y la edición directa en la base se detecta    |
| Equipos remotos sin reloj físico                                    | Checan desde el navegador (celular o computadora) o desde Slack           |
| Correcciones de palabra                                             | Solicitud con motivo, aprobación o rechazo, todo registrado               |
| Nadie confirma sus horas                                            | Cada persona confirma su semana; queda fecha y hora de la confirmación    |
| Reportes armados a mano                                             | Registros por persona y periodo, export a Excel (CSV) y PDF en segundos   |
| Sin visibilidad de jornadas largas                                  | Alertas de jornada sin salida y de límite semanal (configurable)          |

**Marco legal (resumen):** el art. 132 fr. XXXIV de la LFT pide el registro electrónico de la jornada a partir de 2027,
y el art. 804 pide conservar documentos laborales (la configuración permite conservar de 2 a 10 años). Este documento no
es asesoría legal: ver la sección 11.

## 3. Cómo funciona, por rol

### Persona empleada

1. **Checar:** un botón grande que solo ofrece la acción válida (Entrada → Inicio de comida → Fin de comida → Salida).
   El reloj muestra la hora del servidor, no la del celular.
2. **Hoy:** horas trabajadas sin contar la comida y la lista de checadas del día, cada una con su detalle (hora, IP,
   navegador y sello).
3. **Mi registro:** semana de lunes a domingo, horas por día y total contra el límite. Al cerrar la semana la persona
   la **confirma**: es su acuerdo de que el registro refleja su jornada.
4. **Solicitudes:** si olvidó checar o se equivocó, pide una corrección con hora y motivo (mínimo 10 caracteres).

### Administración

1. **Tablero en vivo:** quién está en jornada, en comida o fuera; indicadores del día y de la semana; alertas con
   enlace al detalle (jornada sin salida, más del límite semanal, solicitudes pendientes, semanas sin confirmar).
2. **Solicitudes:** revisa cada corrección con la checada original a la vista; aprueba o rechaza con comentario.
3. **Registros y reportes:** por persona y periodo (hasta 93 días), con las correcciones marcadas; export CSV (abre en
   Excel con acentos) y PDF.
4. **Personas y áreas:** invitar, reenviar o cancelar invitaciones, cambiar rol o área y dar de baja **sin borrar**
   los registros.
5. **Bitácora y verificación de integridad:** quién hizo qué y cuándo, y un botón que recalcula todos los sellos.
6. **Configuración:** límite semanal (1–48 h, 46 h por defecto), alerta de jornada abierta (1–24 h) y años de
   conservación (2–10). Cada cambio queda en la bitácora.

## 4. Seguridad: por qué el registro es inalterable

### 4.1 La hora y los datos los pone el servidor

Al checar, el navegador solo dice **qué** se registra ("Entrada"). La **hora**, la **IP**, el **navegador** y el
**origen** (web o Slack) los asigna el servidor. Si alguien manda una hora inventada, se ignora. La hora nunca va hacia
atrás respecto a la checada anterior, aunque el reloj del servidor se mueva.

### 4.2 Cada checada sella a la anterior (cadena de hashes)

Cada checada guarda un **sello** (hash SHA-256) calculado con sus datos **y el sello de la checada anterior** de esa
misma persona. Es la misma idea que usan los libros contables con folio consecutivo, pero matemática:

```mermaid
flowchart LR
  A["Checada 1<br/>Entrada 09:00<br/>sello A"] --> B["Checada 2<br/>Comida 14:00<br/>usa sello A → sello B"]
  B --> C["Checada 3<br/>Fin comida 15:00<br/>usa sello B → sello C"]
  C --> D["Checada 4<br/>Salida 18:00<br/>usa sello C → sello D"]
```

- Si alguien cambia **cualquier dato** de una checada (por ejemplo, mueve una entrada de 09:22 a 09:15 directo en la
  base), su sello ya no coincide, ni el de las que siguen.
- **"Verificar integridad"** recalcula todas las cadenas y dice exactamente **qué persona, qué checada y desde dónde**
  se rompió. La propia verificación queda en la bitácora.
- En la demo se puede probar: **Demo → Alterar una checada** simula que alguien editó la base y la verificación lo
  detecta al instante.

### 4.3 Nada se edita ni se borra

| Situación                  | Qué pasa                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| Olvidé checar o me equivoqué | Se crea una **solicitud** con motivo; la checada original no cambia                            |
| Administración aprueba     | Se agrega una **checada nueva** encadenada que corrige a la original; las dos quedan visibles  |
| Administración rechaza     | Queda el rechazo con su comentario                                                             |
| Semana ya confirmada y luego corregida | Reportes y PDF la marcan como "corregida después de confirmar", con ambas cifras    |
| Baja de una persona        | Pierde acceso, pero sus registros se conservan                                                 |

### 4.4 Bitácora de solo agregar

Se registran accesos (incluidos los fallidos), invitaciones, activaciones, bajas, cambios de rol o área, checadas,
solicitudes y su resolución, confirmaciones de semana, cambios de configuración y verificaciones de integridad. Cada
entrada guarda **quién, cuándo, qué** y el **antes → después** de lo que cambió. No hay pantalla ni API para editarla o
borrarla.

### 4.5 Acceso y cuentas

- **Roles:** empleado (solo sus datos) y administración. El servidor revisa el permiso en cada petición, no solo la
  pantalla.
- **Contraseñas:** mínimo 10 caracteres; el servidor guarda solo una huella (hash), nunca la contraseña. En la Fase 2
  se usa un algoritmo lento diseñado para contraseñas (bcrypt o argon2id) y límite de intentos.
- **Login:** el mensaje de error no revela si un correo existe en el sistema.
- **Sesión:** vence a las 8 horas.
- **Enlaces de correo:** de un solo uso. Invitación válida 72 horas; recuperación de contraseña válida 1 hora.
- **Privacidad:** al activar su cuenta, la persona acepta el aviso de privacidad y el acuerdo de registro de jornada;
  queda la fecha de aceptación.

### 4.6 Límites honestos y cómo se refuerzan en la Fase 2

- La cadena **detecta** alteraciones, no las impide: quien tenga acceso total a la base podría intentar recalcular
  toda la cadena. Refuerzo: guardar periódicamente el último sello fuera del sistema (por ejemplo, en el reporte
  mensual o con un sello de tiempo externo), respaldos y acceso restringido a la base.
- La IP y el navegador son evidencia de contexto, no prueba de ubicación.
- En la Fase 1 (demo) todo corre en el navegador con datos ficticios: no hay datos reales que proteger.

## 5. Checar desde Slack

Kore Checador **no tiene un chat propio**. En la Fase 2 se instala como **app de Slack** en el espacio de trabajo de la
empresa:

1. Cada persona vincula su usuario de Slack con su cuenta (una sola vez).
2. En cualquier canal escribe `/checar entrada`, `/checar comida` (inicio o fin, según su estado), `/checar salida` o
   `/checar estado`.
3. El bot responde **solo a esa persona** (mensaje efímero) y la checada queda con origen **Slack**, con las mismas
   reglas, hora del servidor y sello que una checada web.
4. El servidor verifica la **firma de Slack** en cada comando, así nadie puede hacerse pasar por Slack.

En la demo, **Demo → Simular Slack (/checar)** imita esa experiencia sin conectarse a Slack.

## 6. Correos electrónicos

| Correo                    | Cuándo se envía                                   | Vigencia del enlace |
| ------------------------- | ------------------------------------------------- | ------------------- |
| Invitación                | Administración da de alta a alguien (o reenvía)   | 72 h, un solo uso   |
| Recuperación de contraseña | La persona la pide desde el login                 | 1 h, un solo uso    |

En la demo los correos no salen del navegador: se ven en **Demo → Simular correos (invitación y contraseña)**, con el
botón que abre el enlace. En la Fase 2 se envían por un proveedor de correo real.

## 7. Reportes

- **Registros** por persona y periodo, con días incompletos, jornadas abiertas y correcciones marcadas.
- **CSV** (abre en Excel con acentos y hora de México, protegido contra fórmulas maliciosas) y **PDF** generado en la
  propia aplicación.
- Las horas siempre se muestran en hora de la Ciudad de México y se guardan en UTC.

## 8. Tecnología (resumen)

- **Pantallas:** Angular 21 + Tailwind CSS; tema claro y oscuro con contraste accesible (WCAG AA), usable en celular y
  solo con teclado. 215 pruebas automáticas.
- **Servidor (Fase 2):** Go + Postgres. La API ya está definida en [api-contrato.md](api-contrato.md) y el modelo de
  datos en [modelo-datos.md](modelo-datos.md): el backend simulado de la Fase 1 cumple exactamente ese contrato, así
  que conectar el servidor real no cambia ninguna pantalla.
- **Código abierto** (licencia MIT); la marca y el logo de Kore no se incluyen en la licencia.

## 9. Estado y siguientes pasos

| Fase   | Contenido                                                                                  | Estado      |
| ------ | ------------------------------------------------------------------------------------------ | ----------- |
| Fase 1 | Aplicación completa (empleado y administración), backend simulado, demo pública, documentación | Terminada   |
| Fase 2 | Servidor Go + Postgres, correos reales, app de Slack, hospedaje y respaldos                | Por iniciar |

### Decisiones que se necesitan para la Fase 2

1. **Hospedaje** del servidor y la base de datos (y política de respaldos).
2. **Revisión jurídica** del aviso de privacidad, del acuerdo de registro de jornada y del periodo de conservación.
3. **Proveedor de correo** para invitaciones y recuperación.
4. **Autorización para instalar la app de Slack** en el espacio de trabajo.
5. **Política interna**: límite semanal, horas para alertar una jornada abierta y quién administra.

## 10. Cómo revisarlo en 5 minutos

1. Abre la [demo](https://vlv-515.github.io/kore_checador/) y entra con **"Usar cuenta de empleado"** (aviso "Modo
   demo"). Registra una entrada y abre su detalle: hora del servidor y sello.
2. **Demo → Simular Slack (/checar)** y escribe `/checar comida`: Checar ya muestra la comida con origen Slack.
3. **Demo → Entrar como administración**: revisa el tablero y sus alertas.
4. **Bitácora → Verificar integridad** ("Cadena íntegra"); luego **Demo → Alterar una checada** y verifica otra vez:
   aparece la checada alterada.
5. **Registros**: exporta un periodo a CSV y PDF.

## 11. Aviso legal

No es asesoría legal; valida con tu área jurídica y con las disposiciones de la STPS.
