import { ViewportScroller } from '@angular/common';
import { DestroyRef, EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map, skip } from 'rxjs';

/** The URL without its query string and fragment. */
export const urlPath = (url: string): string => url.split(/[?#]/, 1)[0];

/**
 * Scrolls to the top when the route path changes. Unlike `scrollPositionRestoration: 'top'`,
 * navigations that only change query params (filters, sort, pagination) keep the scroll position.
 */
export function provideScrollToTopOnPathChange(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const router = inject(Router);
    const scroller = inject(ViewportScroller);

    router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => urlPath(event.urlAfterRedirects)),
        distinctUntilChanged(),
        skip(1), // The initial navigation starts at the top anyway.
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => scroller.scrollToPosition([0, 0]));
  });
}
