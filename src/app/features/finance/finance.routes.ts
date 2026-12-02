import { Routes } from '@angular/router';

/** /admin/finanzas */
export const FINANCE_ROUTES: Routes = [
  { path: '', title: 'Finanzas', data: { permission: ['invoices.view', 'payments.view'] }, loadComponent: () => import('./pages/finance-dashboard/finance-dashboard.component').then((m) => m.FinanceDashboardComponent) },
  { path: 'facturas', title: 'Facturas', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/invoices-list/invoices-list.component').then((m) => m.InvoicesListComponent) },
  { path: 'facturas/:id', title: 'Factura', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/invoice-detail/invoice-detail.component').then((m) => m.InvoiceDetailComponent) },
  { path: 'pagos', title: 'Pagos', data: { permission: 'payments.view' }, loadComponent: () => import('./pages/payments-list/payments-list.component').then((m) => m.PaymentsListComponent) },
  { path: 'cuotas', title: 'Cuotas y conceptos', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/fees-list/fees-list.component').then((m) => m.FeesListComponent) },
  { path: 'cartera', title: 'Cartera', data: { permission: 'invoices.view' }, loadComponent: () => import('./pages/debtors-list/debtors-list.component').then((m) => m.DebtorsListComponent) },
  { path: 'gastos', title: 'Gastos', data: { permission: 'expenses.view' }, loadComponent: () => import('./pages/expenses-list/expenses-list.component').then((m) => m.ExpensesListComponent) },
];
