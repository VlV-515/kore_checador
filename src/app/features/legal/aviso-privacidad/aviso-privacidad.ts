import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KCard } from '../../../shared/k-components';

/** Aviso de privacidad y acuerdo de registro electrónico de jornada (texto de demo). */
@Component({
  selector: 'app-aviso-privacidad',
  imports: [KCard],
  templateUrl: './aviso-privacidad.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoPrivacidad {}
