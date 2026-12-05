import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role-guard';
import { leaveDialogGuard } from '../../core/routing/route-dialog';
import { DIALOG_ROUTE } from '../../core/routing/scroll-to-top';
import { accountResolver, accountTitle } from './account-resolver';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    title: 'Accounts',
    loadComponent: () => import('./accounts-page/accounts-page').then((m) => m.AccountsPage),
  },
  {
    // The account is resolved once here; the page and its dialogs below inherit it.
    path: ':id',
    resolve: { account: accountResolver },
    children: [
      {
        path: '',
        title: accountTitle,
        loadComponent: () => import('./account-page').then((m) => m.AccountPage),
        children: [
          // Add / edit policy dialogs: deep-linkable, and only for roles that can edit.
          {
            path: 'policies/new',
            title: 'New policy',
            data: { [DIALOG_ROUTE]: true },
            canActivate: [roleGuard('underwriter')],
            canDeactivate: [leaveDialogGuard],
            loadComponent: () =>
              import('./policy-form-dialog/policy-form-dialog').then((m) => m.PolicyFormDialog),
          },
          {
            path: 'policies/:policyId/edit',
            title: 'Edit policy',
            data: { [DIALOG_ROUTE]: true },
            canActivate: [roleGuard('underwriter')],
            canDeactivate: [leaveDialogGuard],
            loadComponent: () =>
              import('./policy-form-dialog/policy-form-dialog').then((m) => m.PolicyFormDialog),
          },
        ],
      },
    ],
  },
];
