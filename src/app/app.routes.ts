import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

import { PublicLayoutComponent } from './features/public/layout/public-layout/public-layout.component';
import { HomeComponent } from './features/public/pages/home/home.component';
import { PricingComponent } from './features/public/pages/pricing/pricing.component';
import { ContactComponent } from './features/public/pages/contact/contact.component';
import { AuthLayoutComponent } from './layout/auth-layout/auth-layout.component';

export const routes: Routes = [
  // ---------- Público ----------
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', component: HomeComponent, title: 'Software para propiedad horizontal' },
      { path: 'precios', component: PricingComponent, title: 'Precios' },
      { path: 'contacto', component: ContactComponent, title: 'Contacto' },
    ],
  },

  // ---------- Autenticación ----------
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      {
        path: 'login',
        title: 'Iniciar sesión',
        loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'forgot-password',
        title: 'Recuperar contraseña',
        loadComponent: () => import('./features/auth/pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
      },
      {
        path: 'reset-password',
        title: 'Nueva contraseña',
        loadComponent: () => import('./features/auth/pages/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
      },
      {
        path: 'seleccionar-conjunto',
        title: 'Elegir conjunto',
        canActivate: [authGuard],
        loadComponent: () => import('./features/select-complex/pages/complex-selection/complex-selection.component').then((m) => m.ComplexSelectionComponent),
      },
    ],
  },

  // ---------- Áreas privadas: las agregamos cuando existan los shells ----------
  // { path: 'admin',  canActivate: [complexGuard, roleGuard], data: { roles: [] }, loadComponent: ... },
  // { path: 'portal', canActivate: [complexGuard], loadComponent: ... },
  // { path: 'gate',   canActivate: [complexGuard], loadComponent: ... },

  { path: '**', redirectTo: '' },
];