import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
} from '@angular/router';
import { distinctUntilChanged, filter, map, of, switchMap, timer } from 'rxjs';

/** Navigations that finish sooner (a cached lazy chunk, no resolver) show no bar. */
export const PROGRESS_DELAY_MS = 150;

/**
 * A thin bar at the top of the page while a navigation is in flight, such as the account
 * resolver loading its account, so a click that waits on the server still gets feedback.
 */
@Component({
  selector: 'app-navigation-progress',
  template: `
    @if (active()) {
      <div class="bar" role="progressbar" aria-label="Loading page"></div>
    }
  `,
  styleUrl: './navigation-progress.scss',
})
export class NavigationProgress {
  protected readonly active = toSignal(
    inject(Router).events.pipe(
      filter(
        (event) =>
          event instanceof NavigationStart ||
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError ||
          event instanceof NavigationSkipped,
      ),
      map((event) => event instanceof NavigationStart),
      distinctUntilChanged(),
      // Shown only once the navigation has taken a moment; hidden as soon as it ends.
      switchMap((started) =>
        started ? timer(PROGRESS_DELAY_MS).pipe(map(() => true)) : of(false),
      ),
    ),
    { initialValue: false },
  );
}
