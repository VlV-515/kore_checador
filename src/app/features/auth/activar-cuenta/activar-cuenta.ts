import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorDe, esFallaTransitoria } from '../../../core/http/error.interceptor';
import { ApiError, InvitacionPublica } from '../../../core/models';
import { fechaHoraMx } from '../../../core/utils/fechas-mx';
import {
  KButton,
  KCard,
  KCheckbox,
  KIcon,
  KInput,
  ToastService,
} from '../../../shared/k-components';
import { MIN_CONTRASENA, contrasenasCoinciden } from '../../../shared/validators/contrasenas';
import { aplicarErroresServidor } from '../../../shared/validators/errores-servidor';

/** Activación de cuenta desde la invitación: contraseña + aceptación del aviso y del acuerdo. */
@Component({
  selector: 'app-activar-cuenta',
  imports: [ReactiveFormsModule, RouterLink, KButton, KCard, KCheckbox, KIcon, KInput],
  templateUrl: './activar-cuenta.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivarCuenta implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Parámetro de ruta `:token`. */
  readonly token = input.required<string>();

  protected readonly minimo = MIN_CONTRASENA;
  protected readonly cargando = signal(true);
  protected readonly invitacion = signal<InvitacionPublica | null>(null);
  protected readonly errorToken = signal<ApiError | null>(null);
  protected readonly enviando = signal(false);
  protected readonly fechaHoraMx = fechaHoraMx;

  protected readonly formulario = this.fb.group(
    {
      contrasena: ['', [Validators.required, Validators.minLength(MIN_CONTRASENA)]],
      confirmar: ['', Validators.required],
      aceptaAviso: [false, Validators.requiredTrue],
      aceptaAcuerdo: [false, Validators.requiredTrue],
    },
    { validators: contrasenasCoinciden },
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorToken.set(null);
    this.auth.verInvitacion(this.token()).subscribe({
      next: (inv) => {
        this.invitacion.set(inv);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.errorToken.set(
          esFallaTransitoria(e)
            ? { codigo: 'RED', mensaje: 'No pudimos validar la invitación.' }
            : (apiErrorDe(e) ?? {
                codigo: 'TOKEN_INVALIDO',
                mensaje: 'La invitación no es válida.',
              }),
        );
        this.cargando.set(false);
      },
    });
  }

  protected activar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { contrasena, aceptaAviso, aceptaAcuerdo } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.auth.activar({ token: this.token(), contrasena, aceptaAviso, aceptaAcuerdo }).subscribe({
      next: (r) => {
        this.toast.exito(
          `Tu cuenta está activa, ${r.persona.nombre.split(' ')[0]}.`,
          'Bienvenida/o',
        );
        void this.router.navigateByUrl(this.auth.rutaInicio(), { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        // Falla transitoria: se conserva el formulario (el interceptor ya avisó con un toast).
        if (esFallaTransitoria(e)) return;
        const error = apiErrorDe(e);
        if (error?.detalles) aplicarErroresServidor(this.formulario, error.detalles);
        else
          this.errorToken.set(
            error ?? { codigo: 'ERROR', mensaje: 'No se pudo activar la cuenta.' },
          );
      },
    });
  }
}
