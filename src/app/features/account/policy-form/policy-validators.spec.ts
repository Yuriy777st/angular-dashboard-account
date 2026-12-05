import { FormControl, FormGroup } from '@angular/forms';
import { firstValueFrom, Observable, of } from 'rxjs';
import { PoliciesApi } from '../../../core/api/policies-api';
import { policyTermValidator, UNIQUE_CHECK_DEBOUNCE_MS, uniquePolicyNo } from './policy-validators';

describe('policy validators', () => {
  afterEach(() => vi.useRealTimers());

  const day = (iso: string) => (iso ? new Date(`${iso}T00:00:00`) : null);
  const term = (status: string, effective: string, expiration: string) =>
    policyTermValidator(
      new FormGroup({
        status: new FormControl(status),
        effective: new FormControl(day(effective)),
        expiration: new FormControl(day(expiration)),
      }),
    );

  it('requires the term unless the policy is pending, and keeps the dates in order', () => {
    expect(term('Active', '', '')).toEqual({ termRequired: true });
    expect(term('Pending', '', '')).toBeNull();
    expect(term('Active', '2026-07-01', '2026-06-01')).toEqual({ termOrder: true });
    expect(term('Active', '2026-07-01', '2026-07-01')).toEqual({ termOrder: true });
    expect(term('Active', '2026-07-01', '2027-07-01')).toBeNull();
  });

  it('checks uniqueness after typing pauses, skipping the policy being edited', async () => {
    vi.useFakeTimers();
    const isPolicyNoUnique = vi.fn((policyNo: string) => of(policyNo !== '17030212'));
    const validate = uniquePolicyNo({ isPolicyNoUnique } as unknown as PoliciesApi, 5002);

    const taken = firstValueFrom(validate(new FormControl('17030212')) as Observable<unknown>);
    expect(isPolicyNoUnique).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(UNIQUE_CHECK_DEBOUNCE_MS);

    expect(await taken).toEqual({ taken: true });
    expect(isPolicyNoUnique).toHaveBeenCalledExactlyOnceWith('17030212', 5002);

    const free = firstValueFrom(validate(new FormControl('12345678')) as Observable<unknown>);
    await vi.advanceTimersByTimeAsync(UNIQUE_CHECK_DEBOUNCE_MS);
    expect(await free).toBeNull();
  });

  it('cancels a pending check when a newer value arrives', async () => {
    vi.useFakeTimers();
    const isPolicyNoUnique = vi.fn(() => of(true));
    const validate = uniquePolicyNo({ isPolicyNoUnique } as unknown as PoliciesApi);

    // Angular unsubscribes from the previous check on every new value.
    const first = (validate(new FormControl('1234567')) as Observable<unknown>).subscribe();
    await vi.advanceTimersByTimeAsync(UNIQUE_CHECK_DEBOUNCE_MS - 100);
    first.unsubscribe();
    const last = firstValueFrom(validate(new FormControl('12345678')) as Observable<unknown>);
    await vi.advanceTimersByTimeAsync(UNIQUE_CHECK_DEBOUNCE_MS);
    await last;

    expect(isPolicyNoUnique).toHaveBeenCalledExactlyOnceWith('12345678', undefined);
  });

  it('skips the server for malformed numbers and does not block on a failed check', async () => {
    vi.useFakeTimers();
    const isPolicyNoUnique = vi.fn(
      () => new Observable<boolean>((subscriber) => subscriber.error(new Error('offline'))),
    );
    const validate = uniquePolicyNo({ isPolicyNoUnique } as unknown as PoliciesApi);

    expect(
      await firstValueFrom(validate(new FormControl('12-34')) as Observable<unknown>),
    ).toBeNull();
    const failed = firstValueFrom(validate(new FormControl('12345678')) as Observable<unknown>);
    await vi.advanceTimersByTimeAsync(UNIQUE_CHECK_DEBOUNCE_MS);

    expect(await failed).toBeNull();
    expect(isPolicyNoUnique).toHaveBeenCalledOnce();
  });
});
