import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {
  KAvatar,
  KButton,
  KDrawer,
  KIcon,
  KIconName,
  KLogo,
  KMenu,
  KMenuItem,
} from '../../shared/k-components';
import { environment } from '../../../environments/environment';
import { TemaToggle } from '../tema-toggle/tema-toggle';

interface ItemNav {
  ruta: string;
  label: string;
  icon: KIconName;
  exacto?: boolean;
}

interface GrupoNav {
  titulo: string;
  items: ItemNav[];
}

const MI_JORNADA: ItemNav[] = [
  { ruta: '/checar', label: 'Checar', icon: 'clock' },
  { ruta: '/mi-registro', label: 'Mi registro', icon: 'calendar' },
  { ruta: '/mis-solicitudes', label: 'Mis solicitudes', icon: 'file-text' },
];

const ADMINISTRACION: ItemNav[] = [
  { ruta: '/admin', label: 'Tablero', icon: 'dashboard', exacto: true },
  { ruta: '/admin/personas', label: 'Personas', icon: 'users' },
  { ruta: '/admin/registros', label: 'Registros', icon: 'list' },
  { ruta: '/admin/solicitudes', label: 'Solicitudes', icon: 'inbox' },
  { ruta: '/admin/bitacora', label: 'Bitácora', icon: 'shield-check' },
  { ruta: '/admin/configuracion', label: 'Configuración', icon: 'sliders' },
];

/** Layout autenticado: sidebar y topbar según el rol, tema y menú de la cuenta. */
@Component({
  selector: 'app-shell',
  imports: [
    NgTemplateOutlet,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    KAvatar,
    KButton,
    KDrawer,
    KIcon,
    KLogo,
    KMenu,
    TemaToggle,
  ],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-dvh' },
})
export class Shell {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** En el demo la barra fija de herramientas ocupa la esquina inferior izquierda. */
  protected readonly demo = environment.demo;
  protected readonly menuMovil = signal(false);
  protected readonly grupos = computed<GrupoNav[]>(() =>
    this.auth.esAdmin()
      ? [
          { titulo: 'Administración', items: ADMINISTRACION },
          { titulo: 'Mi jornada', items: MI_JORNADA },
        ]
      : [{ titulo: 'Mi jornada', items: MI_JORNADA }],
  );
  protected readonly etiquetaRol = computed(() =>
    this.auth.esAdmin() ? 'Administración' : 'Empleado',
  );
  protected readonly opcionesCuenta: KMenuItem[] = [
    { valor: 'aviso', label: 'Aviso de privacidad', icon: 'shield' },
    { valor: 'salir', label: 'Cerrar sesión', icon: 'log-out', peligro: true },
  ];

  protected alElegirCuenta(valor: string): void {
    if (valor === 'aviso') void this.router.navigateByUrl('/aviso-privacidad');
    if (valor === 'salir') this.salir();
  }

  protected salir(): void {
    const terminar = () => void this.router.navigateByUrl('/login', { replaceUrl: true });
    this.auth.logout().subscribe({
      next: terminar,
      error: () => {
        this.auth.cerrarSesionLocal();
        terminar();
      },
    });
  }

  protected saltarAlContenido(evento: Event): void {
    evento.preventDefault();
    document.getElementById('contenido')?.focus();
  }
}
