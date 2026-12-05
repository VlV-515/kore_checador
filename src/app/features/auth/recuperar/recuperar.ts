import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { KButton, KCard, KIcon, KInput } from '../../../shared/k-components';
import { environment } from '../../../../environments/environment';

/** Solicitar enlace de recuperación. La respuesta es la misma exista o no el correo. */
@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, KButton, KCard, KIcon, KInput],
  templateUrl: './recuperar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Recuperar {
  private readonly auth = inject(AuthService);
  protected readonly demo = environment.demo;
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    correo: ['', [Validators.required, Validators.email]],
  });

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.auth.recuperar(this.formulario.getRawValue().correo).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
      },
      error: () => this.enviando.set(false),
    });
  }
}
