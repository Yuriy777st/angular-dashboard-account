import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, startWith, Subject } from 'rxjs';
import { LOADING, LoadState, loadOn } from './load-state';

export interface Reloadable<T> {
  readonly state: Signal<LoadState<T>>;
  /** Requests the data again, e.g. from the retry button of an error state. */
  reload(): void;
}

/**
 * Loads `request` once and again on every `reload()`, as a signal of load states.
 * Must be called in an injection context; the subscription ends with that context.
 */
export function reloadable<T>(request: () => Observable<T>): Reloadable<T> {
  const reload$ = new Subject<void>();
  const state = toSignal(loadOn(reload$.pipe(startWith(undefined)), request), {
    initialValue: LOADING,
  });
  return { state, reload: () => reload$.next() };
}
