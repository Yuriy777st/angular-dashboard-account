import { Subject, throwError, of, Observable } from 'rxjs';
import { LoadState, loadOn, toLoadState, dataOf } from './load-state';

function collect<T>(source: Observable<LoadState<T>>): LoadState<T>[] {
  const states: LoadState<T>[] = [];
  source.subscribe((state) => states.push(state));
  return states;
}

describe('load states', () => {
  it('emits loading, then the data', () => {
    expect(collect(toLoadState(of(42)))).toEqual([
      { status: 'loading' },
      { status: 'ready', data: 42 },
    ]);
  });

  it('turns a failed request into an error state instead of an error', () => {
    expect(collect(toLoadState(throwError(() => new Error('down'))))).toEqual([
      { status: 'loading' },
      { status: 'error' },
    ]);
  });

  it('cancels the request in flight when a newer trigger arrives', () => {
    const trigger = new Subject<string>();
    const responses = new Map<string, Subject<string>>();
    const states = collect(
      loadOn(trigger, (query) => {
        const response = new Subject<string>();
        responses.set(query, response);
        return response;
      }),
    );

    trigger.next('first');
    trigger.next('second');
    responses.get('first')?.next('stale');
    responses.get('second')?.next('fresh');

    expect(responses.get('first')?.observed).toBe(false);
    expect(states.map(dataOf).filter(Boolean)).toEqual(['fresh']);
  });
});
