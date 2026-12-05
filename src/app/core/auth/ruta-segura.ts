/** Pantallas de acceso a las que no tiene sentido volver tras iniciar sesión. */
const RUTAS_DE_ACCESO = ['/login', '/recuperar', '/restablecer', '/activar'];

/**
 * Valida el parámetro `volver` del login: solo rutas internas absolutas de la app
 * (sin protocolo, sin `//` ni `\`, sin pantallas de acceso). Si no sirve, devuelve `null`.
 */
export function rutaSegura(destino: string | null | undefined): string | null {
  if (!destino || !destino.startsWith('/')) return null;
  if (destino.startsWith('//') || destino.includes('\\')) return null;
  if (/^\/+[a-z][a-z0-9+.-]*:/i.test(destino)) return null;
  const ruta = destino.split(/[?#]/)[0];
  if (RUTAS_DE_ACCESO.some((r) => ruta === r || ruta.startsWith(`${r}/`))) return null;
  return destino;
}
