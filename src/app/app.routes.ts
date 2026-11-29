import { Routes } from '@angular/router';
import {
  authGuard,
  createAccessGuard,
  guestGuard,
  roleGuard,
} from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/products/products').then((m) => m.Products),
      },
      {
        path: 'cart',
        canActivate: [createAccessGuard],
        loadComponent: () =>
          import('./features/cart/cart').then((m) => m.Cart),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/orders/orders').then((m) => m.Orders),
      },
      {
        path: 'admin/users',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import('./features/admin-users/admin-users').then((m) => m.AdminUsers),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
