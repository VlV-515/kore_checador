import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, cerrarSesionAbiertaGuard, sinSesionGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';
import { roleGuard } from './core/auth/role.guard';
import { PublicLayout } from './layout/public-layout/public-layout';

const enConstruccion = () =>
  import('./features/en-construccion/en-construccion').then((m) => m.EnConstruccion);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => {
      const auth = inject(AuthService);
      return auth.autenticado() ? auth.rutaInicio() : '/login';
    },
  },
  {
    path: '',
    component: PublicLayout,
    children: [
      {
        path: 'login',
        title: 'Iniciar sesión · Kore Checador',
        canActivate: [sinSesionGuard],
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'recuperar',
        title: 'Recuperar contraseña · Kore Checador',
        canActivate: [sinSesionGuard],
        loadComponent: () => import('./features/auth/recuperar/recuperar').then((m) => m.Recuperar),
      },
      {
        path: 'restablecer/:token',
        canActivate: [cerrarSesionAbiertaGuard],
        title: 'Nueva contraseña · Kore Checador',
        loadComponent: () =>
          import('./features/auth/restablecer/restablecer').then((m) => m.Restablecer),
      },
      {
        path: 'activar/:token',
        canActivate: [cerrarSesionAbiertaGuard],
        title: 'Activar cuenta · Kore Checador',
        loadComponent: () =>
          import('./features/auth/activar-cuenta/activar-cuenta').then((m) => m.ActivarCuenta),
      },
      {
        path: 'aviso-privacidad',
        title: 'Aviso de privacidad · Kore Checador',
        loadComponent: () =>
          import('./features/legal/aviso-privacidad/aviso-privacidad').then(
            (m) => m.AvisoPrivacidad,
          ),
      },
      {
        path: 'componentes',
        title: 'Componentes · Kore Checador',
        loadComponent: () =>
          import('./features/componentes/componentes').then((m) => m.Componentes),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'checar',
        title: 'Checar · Kore Checador',
        loadComponent: () => import('./features/checar/checar').then((m) => m.Checar),
      },
      {
        path: 'mi-registro',
        title: 'Mi registro · Kore Checador',
        loadComponent: () => import('./features/mi-registro/mi-registro').then((m) => m.MiRegistro),
      },
      {
        path: 'mis-solicitudes',
        title: 'Mis solicitudes · Kore Checador',
        loadComponent: () =>
          import('./features/solicitudes/mis-solicitudes/mis-solicitudes').then(
            (m) => m.MisSolicitudes,
          ),
      },
      {
        path: 'admin',
        canActivate: [roleGuard('admin')],
        children: [
          {
            path: '',
            title: 'Tablero · Kore Checador',
            loadComponent: () => import('./features/admin/tablero/tablero').then((m) => m.Tablero),
          },
          {
            path: 'personas',
            title: 'Personas · Kore Checador',
            loadComponent: () =>
              import('./features/admin/personas/personas').then((m) => m.Personas),
          },
          {
            path: 'personas/areas',
            title: 'Áreas · Kore Checador',
            loadComponent: () => import('./features/admin/areas/areas').then((m) => m.Areas),
          },
          {
            path: 'registros',
            title: 'Registros · Kore Checador',
            loadComponent: () =>
              import('./features/admin/registros/registros').then((m) => m.Registros),
          },
          {
            path: 'solicitudes',
            title: 'Solicitudes · Kore Checador',
            loadComponent: () =>
              import('./features/admin/solicitudes/solicitudes-admin').then(
                (m) => m.SolicitudesAdmin,
              ),
          },
          {
            path: 'bitacora',
            title: 'Bitácora · Kore Checador',
            loadComponent: enConstruccion,
            data: { titulo: 'Bitácora', entrega: 7 },
          },
          {
            path: 'configuracion',
            title: 'Configuración · Kore Checador',
            loadComponent: enConstruccion,
            data: { titulo: 'Configuración', entrega: 7 },
          },
        ],
      },
    ],
  },
  {
    path: '**',
    title: 'Página no encontrada · Kore Checador',
    loadComponent: () =>
      import('./features/no-encontrada/no-encontrada').then((m) => m.NoEncontrada),
  },
];
