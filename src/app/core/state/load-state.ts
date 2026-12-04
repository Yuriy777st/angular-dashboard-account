import { catchError, map, Observable, of, startWith, switchMap } from 'rxjs';

/** Async data as one value a template can switch on: loading, loaded or failed. */
export type LoadState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly data: T }
  | { readonly status: 'error' };

export const LOADING: LoadState<never> = { status: 'loading' };

/**
 * Wraps a request in load states: `loading` first, then `ready` with the data or `error`.
 * The error itself is reported by the error interceptor, so the stream never errors.
 */
export function toLoadState<T>(source: Observable<T>): Observable<LoadState<T>> {
  return source.pipe(
    map((data): LoadState<T> => ({ status: 'ready', data })),
    startWith(LOADING),
    catchError(() => of<LoadState<T>>({ status: 'error' })),
  );
}

/**
 * Runs `request` for every value of `trigger` (a query, or a retry click) and wraps it in
 * load states. `switchMap` cancels the request in flight when a newer trigger arrives.
 */
export function loadOn<Q, T>(
  trigger: Observable<Q>,
  request: (query: Q) => Observable<T>,
): Observable<LoadState<T>> {
  return trigger.pipe(switchMap((query) => toLoadState(request(query))));
}

/** The data of a loaded state, otherwise `undefined`. */
export function dataOf<T>(state: LoadState<T>): T | undefined {
  return state.status === 'ready' ? state.data : undefined;
}
