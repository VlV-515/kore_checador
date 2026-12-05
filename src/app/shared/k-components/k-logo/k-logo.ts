import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type KLogoVariante = 'cubo' | 'completo';

const LOGOS: Record<KLogoVariante, { src: string; proporcion: number }> = {
  cubo: { src: 'assets/brand/logo.png', proporcion: 222 / 240 },
  completo: { src: 'assets/brand/logo-kore.png', proporcion: 304 / 488 },
};

/**
 * Logo de Kore pintado con `mask-image` + `currentColor`: los PNG son blancos con fondo
 * transparente y así toman el color del tema (o el que herede el componente).
 */
@Component({
  selector: 'k-logo',
  templateUrl: './k-logo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-block shrink-0',
    '[attr.role]': "etiqueta() ? 'img' : null",
    '[attr.aria-label]': 'etiqueta() || null',
    '[attr.aria-hidden]': "etiqueta() ? null : 'true'",
    '[style.height.px]': 'alto()',
    '[style.width.px]': 'ancho()',
  },
  styles: `
    .k-logo-mascara {
      display: block;
      width: 100%;
      height: 100%;
      background-color: currentColor;
      mask-repeat: no-repeat;
      mask-position: center;
      mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
      -webkit-mask-size: contain;
    }
  `,
})
export class KLogo {
  readonly variante = input<KLogoVariante>('cubo');
  readonly alto = input<number>(32);
  readonly etiqueta = input<string>('Kore');

  protected readonly ancho = computed(() => this.alto() * LOGOS[this.variante()].proporcion);
  protected readonly mascara = computed(() => `url(${LOGOS[this.variante()].src})`);
}
