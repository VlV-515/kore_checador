import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Pestañas de navegación entre Personas y Áreas (son rutas: se pueden enlazar). */
@Component({
  selector: 'app-nav-personas',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav
      aria-label="Personas y áreas"
      class="inline-flex rounded-k border border-line bg-surface p-1"
    >
      @for (item of items; track item.ruta) {
        <a
          [routerLink]="item.ruta"
          routerLinkActive="bg-surface-2 text-fg"
          [routerLinkActiveOptions]="{ exact: true }"
          #rla="routerLinkActive"
          [attr.aria-current]="rla.isActive ? 'page' : null"
          class="rounded-[calc(var(--radius-k)-2px)] px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          {{ item.label }}
        </a>
      }
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavPersonas {
  protected readonly items = [
    { ruta: '/admin/personas', label: 'Personas' },
    { ruta: '/admin/personas/areas', label: 'Áreas' },
  ];
}
