import { Injectable, signal } from '@angular/core';

export type KToastTipo = 'info' | 'exito' | 'aviso' | 'error';

export interface KToastDatos {
  id: number;
  tipo: KToastTipo;
  mensaje: string;
  titulo?: string;
  duracion: number;
}

/** Cola de notificaciones; las pinta `<k-toast>` (montado una vez en la raíz). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private siguienteId = 1;
  private readonly temporizadores = new Map<number, ReturnType<typeof setTimeout>>();
  readonly toasts = signal<KToastDatos[]>([]);

  mostrar(datos: Omit<KToastDatos, 'id' | 'duracion'> & { duracion?: number }): number {
    const id = this.siguienteId++;
    const duracion = datos.duracion ?? (datos.tipo === 'error' ? 7000 : 4500);
    const actuales = this.toasts();
    // Máximo 5 visibles: los más viejos se descartan junto con su temporizador.
    actuales.slice(0, Math.max(0, actuales.length - 4)).forEach((t) => this.limpiar(t.id));
    this.toasts.update((lista) => [...lista.slice(-4), { ...datos, id, duracion }]);
    this.programar(id, duracion);
    return id;
  }

  /** Pausa el cierre automático (hover o foco sobre el toast, WCAG 2.2.1). */
  pausar(id: number): void {
    this.limpiar(id);
  }

  /** Reanuda el cierre automático con la duración completa. */
  reanudar(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    if (toast) this.programar(id, toast.duracion);
  }

  private programar(id: number, duracion: number): void {
    this.limpiar(id);
    if (duracion > 0) {
      this.temporizadores.set(
        id,
        setTimeout(() => this.cerrar(id), duracion),
      );
    }
  }

  private limpiar(id: number): void {
    clearTimeout(this.temporizadores.get(id));
    this.temporizadores.delete(id);
  }

  info(mensaje: string, titulo?: string): number {
    return this.mostrar({ tipo: 'info', mensaje, titulo });
  }

  exito(mensaje: string, titulo?: string): number {
    return this.mostrar({ tipo: 'exito', mensaje, titulo });
  }

  aviso(mensaje: string, titulo?: string): number {
    return this.mostrar({ tipo: 'aviso', mensaje, titulo });
  }

  error(mensaje: string, titulo?: string): number {
    return this.mostrar({ tipo: 'error', mensaje, titulo });
  }

  cerrar(id: number): void {
    this.limpiar(id);
    this.toasts.update((lista) => lista.filter((t) => t.id !== id));
  }
}
