import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { ApiError } from '../../../core/models';
import { KButton, KCard, KIcon, KInput, ToastService } from '../../../shared/k-components';
import { MIN_CONTRASENA, contrasenasCoinciden } from '../../../shared/validators/contrasenas';
import { aplicarErroresServidor } from '../../../shared/validators/errores-servidor';

/** Nueva contraseña desde el enlace de recuperación (un solo uso, 1 h). */
@Component({
  selector: 'app-restablecer',
  imports: [ReactiveFormsModule, RouterLink, KButton, KCard, KIcon, KInput],
  templateUrl: './restablecer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Restablecer implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly token = input.required<string>();

  protected readonly minimo = MIN_CONTRASENA;
  protected readonly cargando = signal(true);
  protected readonly errorToken = signal<ApiError | null>(null);
  protected readonly enviando = signal(false);
  protected readonly formulario = inject(NonNullableFormBuilder).group(
    {
      contrasena: ['', [Validators.required, Validators.minLength(MIN_CONTRASENA)]],
      confirmar: ['', Validators.required],
    },
    { validators: contrasenasCoinciden },
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorToken.set(null);
    this.auth.verRecuperacion(this.token()).subscribe({
      next: () => this.cargando.set(false),
      error: (e: unknown) => {
        this.errorToken.set(
          esFallaTransitoria(e)
            ? { codigo: 'RED', mensaje: 'No pudimos validar el enlace.' }
            : (apiErrorDe(e) ?? { codigo: 'TOKEN_INVALIDO', mensaje: 'El enlace no es válido.' }),
        );
        this.cargando.set(false);
      },
    });
  }

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.auth.restablecer(this.token(), this.formulario.getRawValue().contrasena).subscribe({
      next: () => {
        this.toast.exito(
          'Ya puedes iniciar sesión con tu nueva contraseña.',
          'Contraseña actualizada',
        );
        void this.router.navigateByUrl('/login', { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        if (esFallaTransitoria(e)) return;
        const error = apiErrorDe(e);
        if (error?.detalles) aplicarErroresServidor(this.formulario, error.detalles);
        else
          this.errorToken.set(
            error ?? { codigo: 'ERROR', mensaje: 'No se pudo restablecer la contraseña.' },
          );
      },
    });
  }
}
