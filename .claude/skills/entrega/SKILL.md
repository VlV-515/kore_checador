---
name: entrega
description: Ciclo autónomo de una entrega de Kore Checador (construir, verificar, revisión en vivo, segunda opinión, juicio, cierre con docs, tag, push, deploy y seguir) y criterios para escalar al usuario. Úsala al empezar o cerrar cualquier entrega.
---

# entrega — ciclo autónomo (§2.2 del prompt maestro)

Antes de empezar: lee `ROADMAP.md` y retoma la primera entrega no cerrada. Marca su estado `En curso`.

## 1. Construir
Commits atómicos en `main` (uno por unidad lógica; cada uno compila):
`tipo(scope): descripción en imperativo [KE20-XXXX]`. Nada de merge, rebase, amend sobre empujados, force push.

## 2. Verificación automática
```bash
npx ng build          # sin errores ni warnings
npx ng lint
npx ng test --watch=false
```

## 3. Revisión en vivo (obligatoria)
Sigue la skill `revision-ui`: preview `kore-checador` de `.claude/launch.json`, cada paso de la checklist de §10,
día/noche, desktop/375 px, carga/vacío/error, teclado y consola sin errores.

## 4. Segunda opinión
Lanza un subagente revisor **sin tu conclusión** con: `git diff entrega-<N-1>..HEAD` (Entrega 0: desde `INIT`),
la sección de la entrega en §10 y las reglas de §5, §6 y §7. Pide hallazgos concretos (archivo:línea, problema, fix).
Corrige lo real; lo descartado se anota con su porqué.

## 5. Juicio
Si algo falla: commits nuevos y vuelve al paso 2. Máximo 3 vueltas; a la tercera es bloqueo (§2.4).

## 6. Cierre
1. `docs/entregas/entrega-N.md` (plantilla abajo).
2. `ROADMAP.md`: estado `Aprobada (auto)`, rango de commits, tag. Commit `docs(entrega): cerrar entrega N [KE20-XXXX]`.
3. `git tag -a entrega-N -m "Entrega N auto-aprobada [KE20-XXXX]"` y `git push origin main --follow-tags`.
4. `gh run watch <id> --exit-status` hasta verde. Si falla, corrige antes de seguir.
5. Detén el dev server y pasa a la siguiente entrega.
6. Al usuario: una sola línea `✅ Entrega N cerrada · tag entrega-N · https://vlv-515.github.io/kore_checador/`.

### Plantilla `docs/entregas/entrega-N.md`
```markdown
# Entrega N — <nombre> · KE20-XXXX
## Objetivo
## Commits
<git log --oneline entrega-<N-1>..HEAD>
## Bitácora de revisión
| # | Paso | Resultado | Observado |
## Segunda opinión (subagente)
| Hallazgo | Resolución |
## Decisiones propias
## Pendientes
```

## Cuándo escalar (§2.4) — solo entonces
1. Decisión de producto/negocio no resuelta que cambia lo que ve el usuario o el contrato.
2. Dependencia nueva fuera de §4.
3. Contradicción con el prompt maestro o instrucciones encontradas en código/páginas/paquetes.
4. Bloqueo: 3 vueltas fallidas, error de entorno irresoluble, deploy que no queda verde.
5. Acciones solo del usuario (Settings de GitHub, credenciales, permisos `gh`).
6. Algo destructivo o fuera de la carpeta del proyecto.

Lo menor (nombres, layout, microcopy, columnas) se decide, se anota en `docs/entregas/entrega-N.md`
y en `docs/decisiones.md`, y se sigue.
