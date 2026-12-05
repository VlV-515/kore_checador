import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { KToast } from './shared/k-components';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, KToast],
  template: `<router-outlet /><k-toast />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
