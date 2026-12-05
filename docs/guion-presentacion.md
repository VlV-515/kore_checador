# Guion de presentación (10 minutos)

Demo en vivo: https://vlv-515.github.io/kore_checador/ — todo corre en el navegador con datos ficticios. La base
simulada vive en memoria: **recargar la página la reinicia** (útil para empezar limpio; o usa **Demo → Reiniciar demo** en la barra
inferior).

## 0. Contexto (1 min)

- Desde 2027 la LFT (art. 132 fr. XXXIV) obliga a llevar un **registro electrónico de jornada**. Para equipos remotos
  y con horario flexible no sirve un reloj en la pared.
- Kore Checador es un checador web: cada persona registra entrada, comida y salida; el registro es inalterable y el
  equipo de administración ve todo con trazabilidad.
- Esta fase es 100 % front: un backend simulado responde la API con las reglas reales; es el contrato del back de la
  Fase 2.

## 1. La empleada checa (2 min)

1. En el login, **"Usar cuenta de empleado"** (Ana Lucía, empleada demo). Aviso "Modo demo".
2. **Checar:** reloj con la hora del servidor; el botón solo ofrece la acción válida. Registra **Entrada**.
3. Abre la checada en el timeline: hora, IP, navegador y **hash encadenado** (SHA-256 con el hash anterior).
4. Cambia a tema día con el botón de la barra superior (se recuerda).

## 2. Desde el chat del equipo (1 min)

1. En la barra inferior, **"Abrir chat"**. Escribe `/checar comida` → el bot confirma solo a ella.
2. Escribe `/checar algo` → el bot explica los comandos válidos.
3. Cierra el chat: Checar ya muestra "En comida" y la checada con origen **Slack**.

## 3. Mi registro y una corrección (1.5 min)

1. **Mi registro:** semana lunes a domingo, horas por día sin la comida, total contra el límite de 46 h.
2. **Confirmar semana** de la semana anterior (acuerdo de la persona sobre sus horas).
3. En un día pasado, el lápiz **"Solicitar corrección"**: hora correcta y motivo. La original no se toca.

## 4. Administración (3 min)

1. Barra inferior → **Demo → Entrar como administración** (Mariana).
2. **Tablero:** quién está en jornada, en comida o fuera; KPIs; alertas (jornada sin salida, límite semanal, semanas
   sin confirmar, solicitudes). Clic en una alerta → detalle → "Ver registros".
3. **Solicitudes:** revisa la corrección con la checada original a la vista y **aprueba**. Se crea una checada nueva
   que corrige a la original (la original queda tachada en Registros).
4. **Registros:** "Mes anterior" → **Exportar CSV** (abre en Excel con acentos y hora de México) y **PDF**.
5. **Personas:** invitar a alguien → la invitación llega a **Demo → Abrir correo demo** con su enlace de activación.

## 5. Integridad y auditoría (1.5 min)

1. **Bitácora:** filtra por persona; cada cambio con quién, cuándo y antes → después.
2. **Verificar integridad** → "Cadena íntegra".
3. **Demo → Alterar una checada** (simula que alguien editó la base) → **Verificar** de nuevo: "Una cadena
   rota", con la persona, la posición de la checada y el motivo.
4. **Configuración:** sube el límite a 60 → no deja (máximo 48); bájalo a 40 → el tablero recalcula las alertas y el
   cambio queda en la bitácora.

## Cierre

- Es open source (MIT). Para adaptarlo: logo y tokens, áreas y límite, y apuntar `apiUrl` a un backend que cumpla
  [`docs/api-contrato.md`](api-contrato.md).
- Fase 2: back en Go + Postgres, correos reales y bot de Slack.
- No es asesoría legal: valida con tu área jurídica y con las disposiciones de la STPS.
