import { DialogRef } from '@angular/cdk/dialog';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccountsApi } from '../../../core/api/accounts-api';
import { UsersApi } from '../../../core/api/users-api';
import { Account } from '../../../core/models/account.model';
import { User } from '../../../core/models/user.model';
import { nextRequest } from '../../../../testing/next-request';
import { OPTIONS } from '../testing/account-fixtures';
import { AccountForm } from './account-form';
import { AccountFormModel, UNIQUE_NAME_DEBOUNCE_MS } from './account-form-schema';

/** The protected members the tests drive, as the template does. */
interface AccountFormInternals {
  model: { set(value: AccountFormModel): void };
  save(): Promise<void>;
  canClose(): Promise<boolean>;
}

describe('AccountForm', () => {
  let create: ReturnType<typeof vi.fn<AccountsApi['create']>>;
  let close: ReturnType<typeof vi.fn>;
  let http: HttpTestingController;

  beforeEach(() => {
    create = vi.fn<AccountsApi['create']>((draft) => of({ id: 1, ...draft } as Account));
    close = vi.fn();
    const api: Partial<AccountsApi> = {
      options$: of(OPTIONS),
      uniqueNameRequest: (name) => ({ url: '/api/accounts/check-unique', params: { name } }),
      create,
    };
    const users: Partial<UsersApi> = { me$: of({ firstName: 'A', lastName: 'B' } as User) };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AccountsApi, useValue: api },
        { provide: UsersApi, useValue: users },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const nextYear = new Date(new Date().getFullYear() + 1, 0, 15);

  /** Renders the form and enters a valid account whose name check is still running. */
  const start = async (): Promise<AccountFormInternals> => {
    const fixture = TestBed.createComponent(AccountForm);
    await fixture.whenStable();
    const form = fixture.componentInstance as unknown as AccountFormInternals;
    form.model.set({
      name: 'New Co',
      segment: OPTIONS.segments[0],
      line: OPTIONS.lines[0],
      broker: OPTIONS.brokers[0],
      underwriter: OPTIONS.underwriters[0],
      renewalDate: nextYear,
      appetite: 'High',
    });
    await fixture.whenStable();
    return form;
  };

  /** Answers the name check, sent once the debounce has passed. */
  const answerNameCheck = async () => {
    await new Promise((resolve) => setTimeout(resolve, UNIQUE_NAME_DEBOUNCE_MS));
    (await nextRequest(http, '/api/accounts/check-unique?name=New%20Co')).flush({ unique: true });
  };

  it('creates once when saved twice while the name check runs', async () => {
    const form = await start();

    const first = form.save();
    const second = form.save();
    await answerNameCheck();
    await Promise.all([first, second]);

    expect(create).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('refuses to close while a save waits for the name check', async () => {
    const form = await start();

    const saved = form.save();
    expect(await form.canClose()).toBe(false);
    await answerNameCheck();
    await saved;
  });
});
