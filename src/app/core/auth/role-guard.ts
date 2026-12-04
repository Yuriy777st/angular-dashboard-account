import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Toaster } from '../notifications/toaster';
import { Role, Session } from './session';

/**
 * Allows the route only for the given mock roles. Otherwise shows a toast and redirects
 * to the parent route (e.g. `/accounts/103/policies/new` -> `/accounts/103`).
 */
export function roleGuard(...allowed: Role[]): CanActivateFn {
  return (route) => {
    if (allowed.includes(inject(Session).role())) {
      return true;
    }
    inject(Toaster).error('Insufficient permissions: your role cannot open this page.');
    const parentSegments = route.pathFromRoot
      .slice(0, -1)
      .flatMap((snapshot) => snapshot.url.map((segment) => segment.path));
    return inject(Router).createUrlTree(['/', ...parentSegments]);
  };
}
