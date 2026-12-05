import { ViewportScroller } from '@angular/common';
import { DestroyRef, EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map, pairwise } from 'rxjs';

/** The URL without its query string and fragment. */
export const urlPath = (url: string): string => url.split(/[?#]/, 1)[0];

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
 * position, and so do dialog routes opening over the page or closing.
 */
export function provideScrollToTopOnPathChange(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const router = inject(Router);
    const scroller = inject(ViewportScroller);

    router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => ({
          path: urlPath(event.urlAfterRedirects),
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
