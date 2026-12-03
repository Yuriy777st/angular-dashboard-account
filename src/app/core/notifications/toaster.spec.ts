import { TestBed } from '@angular/core/testing';
import { Toaster } from './toaster';

describe('Toaster', () => {
  let toaster: Toaster;

  beforeEach(() => {
    vi.useFakeTimers();
    toaster = TestBed.inject(Toaster);
  });

  afterEach(() => vi.useRealTimers());

  it('dismisses toasts automatically, errors after a longer delay', () => {
    toaster.success('Policy saved');
    toaster.error('Save failed');
    expect(toaster.toasts().map((t) => t.kind)).toEqual(['success', 'error']);

    vi.advanceTimersByTime(4000);
    expect(toaster.toasts().map((t) => t.kind)).toEqual(['error']);

    vi.advanceTimersByTime(2000);
    expect(toaster.toasts()).toEqual([]);
  });

  it('shows the same message only once while it is visible', () => {
    toaster.error('Cannot reach the server');
    toaster.error('Cannot reach the server');

    expect(toaster.toasts()).toHaveLength(1);
  });

  it('can be dismissed manually', () => {
    toaster.info('Not implemented yet');
    toaster.dismiss(toaster.toasts()[0].id);

    expect(toaster.toasts()).toEqual([]);
  });
});
