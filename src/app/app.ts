import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { BandejaCorreo } from './features/demo/bandeja-correo/bandeja-correo';
import { KToast } from './shared/k-components/k-toast/k-toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, KToast, BandejaCorreo],
  template: `
    <router-outlet />
    @if (demo) {
      @defer (on idle) {
        <app-bandeja-correo />
      }
    }
    <k-toast />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly demo = environment.demo;
}
