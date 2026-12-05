import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TemaService } from '../../core/services/tema.service';
import { KButton } from '../../shared/k-components/k-button/k-button';

/** Botón día/noche del topbar. */
@Component({
  selector: 'app-tema-toggle',
  imports: [KButton],
  templateUrl: './tema-toggle.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemaToggle {
  protected readonly tema = inject(TemaService);
  protected readonly etiqueta = computed(() =>
    this.tema.tema() === 'dark' ? 'Cambiar a tema día' : 'Cambiar a tema noche',
  );
}
