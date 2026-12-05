import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const TONOS = [
  'bg-info/20 text-info',
  'bg-success/20 text-success',
  'bg-special/20 text-special',
  'bg-warning/20 text-warning',
  'bg-accent/20 text-accent-fg',
  'bg-danger/20 text-danger',
];

const TAMANOS = { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base' };

/** Avatar con iniciales; el tono se deriva del nombre (estable entre recargas). */
@Component({
  selector: 'k-avatar',
  template: `{{ iniciales() }}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'clases()',
    '[attr.aria-hidden]': "etiquetado() ? null : 'true'",
    '[attr.role]': "etiquetado() ? 'img' : null",
    '[attr.aria-label]': 'etiquetado() ? nombre() : null',
  },
})
export class KAvatar {
  readonly nombre = input.required<string>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Si el avatar va solo (sin el nombre en texto al lado), se anuncia con el nombre. */
  readonly etiquetado = input<boolean>(false);

  protected readonly iniciales = computed(() =>
    this.nombre()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join(''),
  );

  protected readonly clases = computed(() => {
    let n = 0;
    for (const c of this.nombre()) n = (n * 31 + c.charCodeAt(0)) % TONOS.length;
    return `inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold ${TAMANOS[this.size()]} ${TONOS[n]}`;
  });
}
