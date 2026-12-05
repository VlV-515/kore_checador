import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { BarraDemo } from './features/demo/barra-demo/barra-demo';
import { KToast } from './shared/k-components/k-toast/k-toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, KToast, BarraDemo],
  template: `
    <router-outlet />
    @if (demo) {
      @defer (on idle) {
        <app-barra-demo />
      }
    }
    <k-toast />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly demo = environment.demo;
}
