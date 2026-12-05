import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import {
  ACCOUNT_NAME_MAX,
  accountFormSchema,
  AccountFormModel,
  emptyAccountForm,
  toAccountDraft,
  UNIQUE_NAME_DEBOUNCE_MS,
} from './account-form-schema';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const TODAY = new Date(2026, 11, 5);

const VALID: AccountFormModel = {
  name: 'Harbor Freight Co',
  segment: 'Retail',
  line: 'Property',
  broker: 'Lockton',
  underwriter: 'Arthur Reed',
  renewalDate: new Date(2027, 2, 15),
  appetite: 'Medium',
};

describe('accountFormSchema', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function create(initial: AccountFormModel) {
    const model = signal(initial);
    const accountForm = TestBed.runInInjectionContext(() =>
      form(
        model,
        accountFormSchema({
          earliestRenewal: TODAY,
          uniqueNameRequest: (name) => ({ url: '/api/accounts/check-unique', params: { name } }),
        }),
      ),
    );
    return { model, accountForm };
  }

  const messages = (field: FieldTree<unknown>) =>
    field()
      .errors()
      .map((error) => error.message);

  /** Lets a flushed response reach the form (resources resolve asynchronously). */
  async function settle() {
    await wait(0);
    TestBed.tick();
  }

  /** Lets the debounced name check send its request, and returns it. */
  async function nameCheck() {
    await wait(UNIQUE_NAME_DEBOUNCE_MS + 50);
    TestBed.tick();
    return http.expectOne((request) => request.url === '/api/accounts/check-unique');
  }

  it('requires every choice and a renewal date from today on', () => {
    const { model, accountForm } = create(emptyAccountForm());

    expect(messages(accountForm.name)).toEqual(['Account name is required.']);
    expect(messages(accountForm.segment)).toEqual(['Segment is required.']);
    expect(messages(accountForm.appetite)).toEqual(['Appetite is required.']);
    expect(messages(accountForm.renewalDate)).toEqual(['Renewal date is required.']);

    model.update((m) => ({ ...m, renewalDate: new Date(2026, 11, 4) }));
    expect(messages(accountForm.renewalDate)).toEqual(['Renewal date cannot be in the past.']);
    model.update((m) => ({ ...m, renewalDate: TODAY }));
    expect(messages(accountForm.renewalDate)).toEqual([]);
  });

  it('rejects a blank or too long name without asking the server', async () => {
    const { model, accountForm } = create({ ...VALID, name: '   ' });
    expect(messages(accountForm.name)).toEqual(['Account name cannot be only spaces.']);

    model.update((m) => ({ ...m, name: 'x'.repeat(ACCOUNT_NAME_MAX + 1) }));
    expect(messages(accountForm.name)).toEqual([`Use at most ${ACCOUNT_NAME_MAX} characters.`]);

    await wait(UNIQUE_NAME_DEBOUNCE_MS + 50);
    TestBed.tick();
    http.expectNone((request) => request.url === '/api/accounts/check-unique');
  });

  it('checks the name with the server, cancelling the check of an older name', async () => {
    const { model, accountForm } = create({ ...VALID, name: 'Harbor' });
    TestBed.tick();
    const first = await nameCheck();
    expect(accountForm.name().pending()).toBe(true);

    model.update((m) => ({ ...m, name: '  NAMEX Tech Solutions ' }));
    const second = await nameCheck();
    expect(first.cancelled).toBe(true);
    expect(second.request.params.get('name')).toBe('NAMEX Tech Solutions');
    second.flush({ unique: false });
    await settle();
    expect(messages(accountForm.name)).toEqual(['An account with this name already exists.']);

    // A failed check does not block the form: the server checks again on save.
    model.update((m) => ({ ...m, name: 'Harbor Freight Co' }));
    (await nameCheck()).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(accountForm().valid()).toBe(true);
  });

  it('turns a valid model into the API draft, keeping the local calendar date', () => {
    expect(
      toAccountDraft({
        ...VALID,
        name: '  Harbor Freight Co ',
        renewalDate: new Date(2027, 0, 1, 23, 30),
      }),
    ).toEqual({
      name: 'Harbor Freight Co',
      segment: 'Retail',
      line: 'Property',
      broker: 'Lockton',
      underwriter: 'Arthur Reed',
      renewalDate: '2027-01-01',
      appetite: 'Medium',
    });
  });
});
