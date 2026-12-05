# Contrato de la API — Kore Checador v1

Este documento es lo que implementará el backend Go de la Fase 2. En la Fase 1 lo cumple el backend simulado
(`src/app/mock-backend/`): cada handler de ahí es la referencia ejecutable de un endpoint.

> La Fase 2 solo quita el interceptor mock y cambia `apiUrl`. Ningún componente, service ni modelo cambia.

## Convenciones

| Tema | Regla |
|---|---|
| Base | `${apiUrl}/api/v1` |
| Formato | JSON, llaves en **camelCase** |
| Fechas | String ISO-8601 en **UTC** (`2026-12-04T15:02:11.000Z`). La UI convierte a `America/Mexico_City`. |
| Auth | `Authorization: Bearer <token>` en todo salvo los endpoints marcados como públicos |
| Listas | `{ items: T[], total: number, pagina: number, tamanoPagina: number }`; query `pagina` (1..n), `tamanoPagina` |
| Errores | Status HTTP real + cuerpo `ApiError` |
| Reglas de servidor | Hora, IP, user-agent, validaciones, permisos, hash, tokens y bitácora se resuelven **en el servidor** |

### `ApiError`

```json
{ "codigo": "SECUENCIA_INVALIDA", "mensaje": "No puedes registrar SALIDA sin una ENTRADA.", "detalles": { "tipo": "..." } }
```

| Status | Uso |
|---|---|
| 400 | Request mal formado |
| 401 | Sin token, token inválido o expirado (`SESION_EXPIRADA`) |
| 403 | Rol sin permiso (`SIN_PERMISO`) |
| 404 | Recurso inexistente (`NO_ENCONTRADO`) |
| 405 | Método no soportado en una ruta existente (`METODO_NO_PERMITIDO`) |
| 409 | Conflicto de estado (secuencia de checadas, duplicados) |
| 422 | Validación de campos (`VALIDACION`, con `detalles` por campo) |
| 500 | Error inesperado (`ERROR_INTERNO`) |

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
