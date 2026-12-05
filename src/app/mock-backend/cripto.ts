/** SHA-256 en hexadecimal con Web Crypto (lo mismo que hará el servidor). */
export async function sha256Hex(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest('SHA-256', datos);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hash de contraseña del mock: SHA-256 de `${personaId}:${contrasena}` (sal = id). */
export function hashContrasena(personaId: string, contrasena: string): Promise<string> {
  return sha256Hex(`${personaId}:${contrasena}`);
}
