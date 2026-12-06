import { Route, Routes } from '@angular/router';
import { roleGuard } from './core/auth/role-guard';
import { MODAL_OUTLET, NEW_ACCOUNT_DIALOG } from './core/routing/modal-outlet';
import { leaveDialogGuard } from './core/routing/route-dialog';

const comingSoon = (path: string, heading: string): Route => ({
  path,
  title: heading,
  data: { heading },
  loadComponent: () =>
    import('./shared/ui/coming-soon/coming-soon-page').then((m) => m.ComingSoonPage),
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  {
    path: 'accounts',
    loadChildren: () => import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
  },
  comingSoon('brokers', 'Brokers'),
  comingSoon('submissions', 'Submissions'),
  comingSoon('organizations', 'Organizations'),
  comingSoon('goals-rules', 'Goals & Rules'),
  comingSoon('admin', 'Admin'),
  // Add account dialog over whichever page opened it: `/dashboard(modal:new-account)`.
  {
    path: NEW_ACCOUNT_DIALOG,
    outlet: MODAL_OUTLET,
    title: 'New account',
    canActivate: [roleGuard('underwriter')],
    canDeactivate: [leaveDialogGuard],
    loadComponent: () =>
      import('./features/account/account-form-dialog/account-form-dialog').then(
        (m) => m.AccountFormDialog,
      ),
  },
  { path: '**', redirectTo: 'dashboard' },
];
