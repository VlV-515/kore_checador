import { Routes } from '@angular/router';
import { PublicLayout } from './layout/public-layout/public-layout';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'componentes' },
      {
        path: 'componentes',
        title: 'Componentes · Kore Checador',
        loadComponent: () =>
          import('./features/componentes/componentes').then((m) => m.Componentes),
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
