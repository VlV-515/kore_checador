/** Generador pseudoaleatorio con semilla fija (mulberry32): todos ven los mismos datos. */
export function crearPrng(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero en [min, max]. */
export function entre(rand: () => number, min: number, max: number): number {
  return Math.floor(min + rand() * (max - min + 1));
}

/** Token hexadecimal de `bytes` bytes a partir del PRNG (solo para la semilla). */
export function tokenSemilla(rand: () => number, bytes = 24): string {
  return Array.from({ length: bytes }, () =>
    Math.floor(rand() * 256)
      .toString(16)
      .padStart(2, '0'),
  ).join('');
}

/** Token aleatorio criptográfico (tokens generados en runtime). */
export function tokenAleatorio(bytes = 24): string {
  const datos = new Uint8Array(bytes);
  crypto.getRandomValues(datos);
  return Array.from(datos, (b) => b.toString(16).padStart(2, '0')).join('');
}
