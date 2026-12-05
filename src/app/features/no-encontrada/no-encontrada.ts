import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KIcon } from '../../shared/k-components';

/** Página 404 de la SPA. */
@Component({
  selector: 'app-no-encontrada',
  imports: [RouterLink, KIcon],
  templateUrl: './no-encontrada.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-dvh items-center justify-center p-6' },
})
export class NoEncontrada {}
