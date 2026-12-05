import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'dark' | 'light';

/** Llave de `localStorage`; la misma que lee el script inline de `index.html`. */
export const LLAVE_TEMA = 'kore-checador.tema';

/** Tema día/noche: estado inicial de `prefers-color-scheme`, persistido en `localStorage`. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly documento = inject(DOCUMENT);

  readonly tema = signal<Tema>(this.leerInicial());

  constructor() {
    effect(() => {
      const tema = this.tema();
      this.documento.documentElement.setAttribute('data-theme', tema);
      try {
        localStorage.setItem(LLAVE_TEMA, tema);
      } catch {
        // almacenamiento no disponible (modo privado): el tema vive solo en memoria
      }
    });
  }

  alternar(): void {
    this.tema.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  private leerInicial(): Tema {
    const actual = this.documento.documentElement.getAttribute('data-theme');
    if (actual === 'light' || actual === 'dark') return actual;
    return this.documento.defaultView?.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  }
}
