---
name: revision-ui
description: Cómo revisar en vivo una entrega de Kore Checador en el navegador integrado (preview, checklist, día y noche, 375 px y desktop, teclado, carga/vacío/error, contraste y consola limpia), con la plantilla de bitácora de revisión.
---

# revision-ui — revisión en vivo

## Preparar
1. Levanta el preview con la configuración `kore-checador` de `.claude/launch.json`
   (herramienta `preview_start` con `name: "kore-checador"`). Si no está disponible: `npx ng serve --port 4200` en segundo plano.
2. Abre `http://localhost:4200/`. Solo localhost.

## Recorrido
1. **Checklist de §10** de la entrega, paso por paso: clic, escribir, navegar. Anota ✅/❌ y lo observado.
2. **Lectura**: usa `read_page` / `get_page_text` / `find` para verificar textos, roles y estructura. Screenshots solo para juzgar lo visual.
3. **Temas**: noche (default) y día (toggle del topbar o `localStorage.tema`). Revisa contraste y que no haya colores fuera de tokens.
4. **Tamaños**: desktop y móvil 375 px (`resize_window` preset `mobile`, luego `desktop` al terminar).
5. **Estados**: carga (skeleton visible durante la latencia del mock), vacío (`k-empty-state`) y error (toast/mensaje). Para forzar error usa datos inválidos o la barra de demo.
6. **Teclado**: `Tab`/`Shift+Tab` recorren en orden lógico, foco siempre visible, `Enter`/`Espacio` activan, `Esc` cierra modal/drawer y el foco regresa al disparador; el modal atrapa el foco.
7. **Consola**: `read_console_messages` con `onlyErrors: true` → cero errores. Revisa también warnings relevantes.
8. **Red**: `read_network_requests` → ninguna petición a dominios externos.

## Plantilla de bitácora
```markdown
| # | Paso | Resultado | Observado |
|---|---|---|---|
| 1 | <paso de §10> | ✅ | <qué se vio> |
| — | Noche / día | ✅ | |
| — | Desktop / 375 px | ✅ | |
| — | Carga / vacío / error | ✅ | |
| — | Teclado y foco | ✅ | |
| — | Consola sin errores | ✅ | |
```

Al terminar la entrega, detén el preview (`preview_stop`).
