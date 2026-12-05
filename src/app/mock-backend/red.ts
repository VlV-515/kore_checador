/** IP simulada estable por persona, de los rangos de documentación (RFC 5737). */
export function ipDe(personaId: string, rango: 'web' | 'slack' = 'web'): string {
  let n = 0;
  for (const c of personaId) n = (n * 31 + c.charCodeAt(0)) % 251;
  return rango === 'web' ? `203.0.113.${n + 2}` : `198.51.100.${n + 2}`;
}
