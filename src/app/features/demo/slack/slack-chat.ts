import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  model,
  computed,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorDe } from '../../../core/http/error.interceptor';
import { TipoRespuestaSlack } from '../../../core/models';
import { horaMx } from '../../../core/utils/fechas-mx';
import { KButton, KIcon, KInput, KModal } from '../../../shared/k-components';
import { SincronizacionService } from '../../../core/services/sincronizacion.service';
import { DemoService } from '../demo.service';

interface Mensaje {
  id: number;
  autor: 'persona' | 'bot';
  texto: string;
  ts: string;
  tipo?: TipoRespuestaSlack;
}

export const COMANDOS_SLACK = [
  '/checar entrada',
  '/checar comida',
  '/checar salida',
  '/checar estado',
];

/**
 * Simulación del comando de Slack (sin logo ni colores de Slack; la app no tiene chat propio): `/checar entrada|salida|comida|estado`
 * registra con `origen: 'slack'` y el bot responde solo a quien escribió.
 */
@Component({
  selector: 'app-slack-chat',
  imports: [ReactiveFormsModule, KButton, KIcon, KInput, KModal],
  templateUrl: './slack-chat.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlackChat {
  private readonly demo = inject(DemoService);
  private readonly injector = inject(Injector);
  private readonly documento = inject(DOCUMENT);
  private readonly sincronizacion = inject(SincronizacionService);
  protected readonly auth = inject(AuthService);
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');

  readonly abierto = model(false);

  protected readonly comandos = COMANDOS_SLACK;
  protected readonly horaMx = horaMx;
  protected readonly mensajes = signal<Mensaje[]>([]);
  protected readonly enviando = signal(false);
  protected readonly texto = new FormControl('', { nonNullable: true });
  private secuencia = 0;

  private readonly personaId = computed(() => this.auth.persona()?.id ?? null);

  constructor() {
    // Al abrir, el foco va al campo de comando (el modal enfoca primero el botón de cerrar).
    effect((alLimpiar) => {
      if (!this.abierto()) return;
      const id = setTimeout(() => this.enfocarCampo());
      alLimpiar(() => clearTimeout(id));
    });
    // Las respuestas son efímeras: al cambiar de cuenta (o cerrar sesión) no se muestran a otra persona.
    effect(() => {
      this.personaId();
      untracked(() => this.mensajes.set([]));
    });
  }

  private enfocarCampo(): void {
    // El modal vive en el overlay del CDK, fuera del host.
    this.documento.querySelector<HTMLInputElement>('[data-slack-campo] input')?.focus();
  }

  protected usar(comando: string): void {
    this.texto.setValue(comando);
    this.enviar();
  }

  protected enviar(): void {
    const texto = this.texto.value.trim();
    if (!texto || this.enviando()) return;
    this.agregar({ autor: 'persona', texto, ts: new Date().toISOString() });
    this.texto.setValue('');
    this.enviando.set(true);
    this.demo.comandoSlack(texto).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.agregar({ autor: 'bot', texto: r.texto, ts: r.ts, tipo: r.tipo });
        if (r.tipo === 'ok') this.sincronizacion.avisar();
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.agregar({
          autor: 'bot',
          texto: apiErrorDe(e)?.mensaje ?? 'No pude procesar el comando. Intenta de nuevo.',
          ts: new Date().toISOString(),
          tipo: 'error',
        });
      },
    });
  }

  private agregar(m: Omit<Mensaje, 'id'>): void {
    this.secuencia += 1;
    this.mensajes.update((lista) => [...lista, { ...m, id: this.secuencia }]);
    afterNextRender(
      () => {
        const el = this.lista()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      },
      { injector: this.injector },
    );
  }
}
