import { Route, Routes } from '@angular/router';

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
  { path: '**', redirectTo: 'dashboard' },
];
