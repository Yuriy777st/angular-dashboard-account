import { DialogRef } from '@angular/cdk/dialog';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccountsApi } from '../../../core/api/accounts-api';
import { UsersApi } from '../../../core/api/users-api';
import { Account } from '../../../core/models/account.model';
import { User } from '../../../core/models/user.model';
import { AccountForm } from './account-form';
import { AccountFormModel } from './account-form-schema';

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
      options$: of({
        segments: ['Retail'],
        lines: ['Property'],
        brokers: ['Aon'],
        underwriters: [],
      }),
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
      segment: 'Retail',
      line: 'Property',
      broker: 'Aon',
      underwriter: 'Laura Mendes',
      renewalDate: nextYear,
      appetite: 'High',
    });
    await fixture.whenStable();
    return form;
  };

  /** Answers the debounced name check once it is sent. */
  const answerNameCheck = () =>
    vi.waitFor(() =>
      http.expectOne((req) => req.url === '/api/accounts/check-unique').flush({ unique: true }),
    );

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
