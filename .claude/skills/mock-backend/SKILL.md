---
name: mock-backend
description: Cómo agregar o cambiar un endpoint del backend simulado de Kore Checador (handler por recurso, reglas de servidor, errores, bitácora y docs/api-contrato.md). El mock ES el contrato que implementará el back Go en la Fase 2.
---

# mock-backend — el contrato de la API

> **Fase 2 solo quita el interceptor mock y cambia `apiUrl`.** Si un cambio obligaría a tocar un componente,
> service o modelo en la Fase 2, está mal diseñado.

## Piezas

- `src/app/mock-backend/mock-backend.interceptor.ts`: atrapa `/api/v1/**`, aplica latencia (200–600 ms),
  resuelve la sesión desde `Authorization: Bearer`, despacha al router y convierte `ApiFalla` en `HttpErrorResponse`.
- `src/app/mock-backend/router.ts`: tabla `{ metodo, patron, handler }` con parámetros `:id`.
- `src/app/mock-backend/handlers/<recurso>.handler.ts`: un archivo por recurso (como un controller Go).
- `src/app/mock-backend/mock-db.ts`: estado en memoria generado desde `semilla.ts` + `src/assets/mock/*.json`
  con PRNG de semilla fija y fechas relativas a hoy. Recargar = volver a la semilla.
- Se registra en `app.config.ts` **solo si `environment.useMock`**. Nada fuera de `mock-backend/` lo importa.

## Reglas de servidor (siempre en el handler, nunca en el componente)

- Hora (`new Date().toISOString()` en el handler), IP (de rango de documentación, asignada por sesión),
  user-agent (del header `User-Agent`/`navigator.userAgent` que manda el request), validaciones, permisos por rol,
  hash SHA-256 (Web Crypto), generación de tokens y **escritura en la bitácora**.
- JSON en camelCase, fechas ISO-8601 UTC.
- Listas: `{ items, total, pagina, tamanoPagina }` (query `pagina`, `tamanoPagina`, filtros).
- Errores: status real (400, 401, 403, 404, 409, 422) y cuerpo `{ codigo, mensaje, detalles? }`
  (`detalles` = errores por campo). Lanza `new ApiFalla(status, codigo, mensaje, detalles?)`.
- Mensajes de error de login genéricos (no revelar si el correo existe).

## Pasos para un endpoint nuevo

1. Modelo/DTO en `core/models/` (lo comparten service y handler; es parte del contrato).
2. Handler en `handlers/<recurso>.handler.ts`: valida → autoriza (`requiereRol`) → aplica regla → escribe bitácora → responde.
3. Regístralo en `router.ts`.
4. Prueba Vitest del handler (casos feliz, 4xx y permisos).
5. Documenta en `docs/api-contrato.md`: método, ruta, rol, request, response, errores y reglas de negocio.
6. Service en `core/services/` que lo consume. Commit: `feat(api): …` + `docs(api): …`.
