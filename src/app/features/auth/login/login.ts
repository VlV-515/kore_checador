import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorDe } from '../../../core/http/error.interceptor';
import { KButton, KCard, KIcon, KInput, KLogo } from '../../../shared/k-components';
import { environment } from '../../../../environments/environment';
import { USUARIOS_DEMO } from '../../demo/usuarios-demo';

/** Inicio de sesión. El error es genérico: nunca revela si el correo existe. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, KButton, KCard, KIcon, KInput, KLogo],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Query params (withComponentInputBinding). */
  readonly volver = input<string>();
  readonly motivo = input<string>();

  protected readonly demo = environment.demo;
  protected readonly usuariosDemo = USUARIOS_DEMO;
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly formulario = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', Validators.required],
  });

  protected usarDemo(correo: string, contrasena: string): void {
    this.formulario.setValue({ correo, contrasena });
    this.error.set(null);
  }

  protected entrar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.auth.login(this.formulario.getRawValue()).subscribe({
      next: () => {
        const destino = this.volver();
        const seguro = destino?.startsWith('/') && !destino.startsWith('//') ? destino : null;
        void this.router.navigateByUrl(seguro ?? this.auth.rutaInicio(), { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.error.set(apiErrorDe(e)?.mensaje ?? 'No se pudo iniciar sesión. Intenta de nuevo.');
      },
    });
  }
}
