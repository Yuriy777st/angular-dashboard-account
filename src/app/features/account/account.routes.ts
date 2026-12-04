import { Routes } from '@angular/router';

export const ACCOUNT_ROUTES: Routes = [
  {
    // The accounts list is out of scope; the Dashboard "My accounts" table is the entry point.
    path: '',
    title: 'Accounts',
    data: { heading: 'Accounts' },
    loadComponent: () =>
      import('../../shared/ui/coming-soon/coming-soon-page').then((m) => m.ComingSoonPage),
  },
  {
    path: ':id',
    title: 'Account',
    loadComponent: () => import('./account-page').then((m) => m.AccountPage),
  },
];
