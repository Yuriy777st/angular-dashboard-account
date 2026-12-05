import { inject } from '@angular/core';
import { CanActivateFn, PRIMARY_OUTLET, Router } from '@angular/router';
import { Toaster } from '../notifications/toaster';
import { Role, Session } from './session';

/**
 * Allows the route only for the given mock roles. Otherwise shows a toast and redirects
 * to the parent route (e.g. `/accounts/103/policies/new` -> `/accounts/103`). A route of
 * a secondary outlet is dropped from the URL instead, so the page underneath stays
 * (`/dashboard(modal:new-account)` -> `/dashboard`).
 */
export function roleGuard(...allowed: Role[]): CanActivateFn {
  return (route, state) => {
    if (allowed.includes(inject(Session).role())) {
      return true;
    }
    inject(Toaster).error('Insufficient permissions: your role cannot open this page.');
    const router = inject(Router);
    if (route.outlet !== PRIMARY_OUTLET) {
      const target = router.parseUrl(state.url);
      delete target.root.children[route.outlet];
      return target;
    }
    const parentSegments = route.pathFromRoot
      .slice(0, -1)
      .flatMap((snapshot) => snapshot.url.map((segment) => segment.path));
    return router.createUrlTree(['/', ...parentSegments]);
  };
}
