import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AccountsApi } from '../../core/api/accounts-api';
import { Account } from '../../core/models/account.model';
import { Toaster } from '../../core/notifications/toaster';

/**
 * Loads the account before its page opens, so the page renders with data (no empty
 * header). An unknown or unreachable account goes back to the dashboard; the error
 * toast comes from the error interceptor.
 */
export const accountResolver: ResolveFn<Account> = (route) => {
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    inject(Toaster).error('This account does not exist.');
    return new RedirectCommand(router.parseUrl('/dashboard'));
  }
  return inject(AccountsApi)
    .get(id)
    .pipe(catchError(() => of(new RedirectCommand(router.parseUrl('/dashboard')))));
};

/** Page title from the account resolved by the parent route. */
export const accountTitle: ResolveFn<string> = (route) =>
  (route.parent?.data['account'] as Account | undefined)?.name ?? 'Account';
