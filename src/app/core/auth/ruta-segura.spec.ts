import { rutaSegura } from './ruta-segura';

describe('rutaSegura', () => {
  it('acepta rutas internas con query', () => {
    expect(rutaSegura('/admin/personas')).toBe('/admin/personas');
    expect(rutaSegura('/mi-registro?semana=2026-W49')).toBe('/mi-registro?semana=2026-W49');
  });

  it.each([
    undefined,
    null,
    '',
    'admin',
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
  ])('rechaza destinos externos o mal formados: %s', (destino) =>
    expect(rutaSegura(destino)).toBeNull(),
  );

  it('rechaza volver a pantallas de acceso', () => {
    expect(rutaSegura('/login')).toBeNull();
    expect(rutaSegura('/login?volver=/admin')).toBeNull();
    expect(rutaSegura('/activar/abc')).toBeNull();
    expect(rutaSegura('/restablecer/abc')).toBeNull();
  });
});
