# Marca Kore

Los archivos de esta carpeta (`logo.png`, `logo-kore.png`) y `public/favicon.ico` son marca de Kore.
**No están cubiertos por la licencia MIT del repositorio**: no los reutilices en otro producto.

## Reemplazarlos en tu fork

1. Pon tu logo como PNG o SVG **blanco con fondo transparente** (el componente `k-logo` lo pinta con
   `mask-image` y toma el color del tema).
2. Sustituye `logo.png` (isotipo) y `logo-kore.png` (logo completo) con los mismos nombres, o ajusta las rutas
   y proporciones en `src/app/shared/k-components/k-logo/k-logo.ts`.
3. Cambia `public/favicon.ico`.
