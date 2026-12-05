import { ViewportScroller } from '@angular/common';
import { DestroyRef, EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, PRIMARY_OUTLET, Router } from '@angular/router';
import { distinctUntilChanged, filter, map, pairwise } from 'rxjs';

/**
 * The path of the page in the primary outlet: without the query string, the fragment and
 * secondary outlets (a dialog in the modal outlet opens over the same page).
 */
export function pagePath(router: Router, url: string): string {
  return router.parseUrl(url).root.children[PRIMARY_OUTLET]?.toString() ?? '';
}

/**
 * Route data flag of routes that open over the current page (e.g. a dialog route).
 * Opening or closing them keeps the page's scroll position.
 */
export const DIALOG_ROUTE = 'dialog';

function isDialogRoute(root: ActivatedRouteSnapshot): boolean {
  for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
    if (route.routeConfig?.data?.[DIALOG_ROUTE]) return true;
  }
  return false;
}

/**
 * Scrolls to the top when the route path changes. Unlike `scrollPositionRestoration: 'top'`,
 * navigations that only change query params (filters, sort, pagination) keep the scroll
 * position, and so do dialogs opening over the page or closing: dialog routes and routes of
 * the modal outlet.
 */
export function provideScrollToTopOnPathChange(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const router = inject(Router);
    const scroller = inject(ViewportScroller);

    router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => ({
          path: pagePath(router, event.urlAfterRedirects),
          dialog: isDialogRoute(router.routerState.snapshot.root),
        })),
        distinctUntilChanged((a, b) => a.path === b.path),
        pairwise(), // The initial navigation starts at the top anyway.
        filter(([previous, next]) => !previous.dialog && !next.dialog),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => scroller.scrollToPosition([0, 0]));
  });
}
