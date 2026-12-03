import { Routes } from '@angular/router';
import { pendingChangesGuard, resourceRoutes } from '../../shared/crud/resource-routes';
import {
  BILLING_SETTINGS, FEE_CONCEPTS_RESOURCE, FEE_SCHEDULES_RESOURCE, INVOICES_RESOURCE, PAYMENTS_RESOURCE, RECEIVABLES_RESOURCE, USURY_RATES_RESOURCE,
} from './finance.resources';
import { BANK_ACCOUNTS_RESOURCE, EXPENSES_RESOURCE, EXPENSE_CATEGORIES_RESOURCE, EXPENSE_PAYMENTS_RESOURCE } from './expenses.resources';

/** /admin/finanzas — facturas, pagos, conceptos, tarifas, cartera, tasas (finance.resources.ts) y gastos (expenses.resources.ts) salen del motor CRUD. */
export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Finanzas',
    data: { permission: ['invoices.view', 'payments.view'] },
    loadComponent: () => import('./pages/finance-overview/finance-overview.page').then((m) => m.FinanceOverviewPage),
  },
  { path: 'facturas', children: resourceRoutes(INVOICES_RESOURCE) },
  { path: 'pagos', children: resourceRoutes(PAYMENTS_RESOURCE) },
  { path: 'conceptos', children: resourceRoutes(FEE_CONCEPTS_RESOURCE) },
  { path: 'tarifas', children: resourceRoutes(FEE_SCHEDULES_RESOURCE) },
  { path: 'tasas-usura', children: resourceRoutes(USURY_RATES_RESOURCE) },
  // Reporte: solo el listado (las filas llevan al estado de cuenta).
  { path: 'cartera', children: resourceRoutes(RECEIVABLES_RESOURCE).slice(0, 1) },
  {
    path: 'estado-cuenta/:unitId',
    title: 'Estado de cuenta',
    data: { permission: 'invoices.view' },
    loadComponent: () => import('./pages/unit-statement/unit-statement.page').then((m) => m.UnitStatementPage),
  },
  {
    path: 'configuracion',
    title: 'Configuración de facturación',
    data: { permission: 'settings.view', settings: BILLING_SETTINGS },
    loadComponent: () => import('../../shared/crud/settings-page/settings.page').then((m) => m.SettingsPage),
    canDeactivate: [pendingChangesGuard],
  },
  {
    path: 'gastos',
    children: [
      // Egresos: solo listado (cada fila lleva a su gasto).
      { path: 'egresos', children: resourceRoutes(EXPENSE_PAYMENTS_RESOURCE).slice(0, 1) },
      { path: 'categorias', children: resourceRoutes(EXPENSE_CATEGORIES_RESOURCE) },
      { path: 'cuentas', children: resourceRoutes(BANK_ACCOUNTS_RESOURCE) },
      ...resourceRoutes(EXPENSES_RESOURCE),
    ],
  },
  // Ruta anterior de conceptos.
  { path: 'cuotas', redirectTo: 'conceptos' },
];
