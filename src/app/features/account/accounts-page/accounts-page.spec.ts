import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { nextRequest } from '../../../../testing/next-request';
import { Session } from '../../../core/auth/session';
import { Account, AccountOptions } from '../../../core/models/account.model';
import { Toaster } from '../../../core/notifications/toaster';
import { UNIQUE_NAME_DEBOUNCE_MS } from '../account-form/account-form-schema';
import { ACCOUNT_ROUTES } from '../account.routes';
import { ACCOUNT } from '../testing/account-fixtures';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const OPTIONS: AccountOptions = {
  segments: ['Retail', 'Shipping/Logistics'],
  lines: ['Marine Cargo', 'Property'],
  brokers: ['Lockton', 'Marsh McLennan'],
  underwriters: ['Arthur Reed', 'Kate Johnson'],
};

describe('AccountsPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'accounts', children: ACCOUNT_ROUTES }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('lists the accounts at /accounts, keeping the view in its own URL', async () => {
    const harness = await RouterTestingHarness.create('/accounts?status=Active&page=2');
    const request = http.expectOne((r) => r.url === '/api/accounts');
    expect(request.request.params.get('status')).toBe('Active');
    expect(request.request.params.get('_page')).toBe('2');
    request.flush([ACCOUNT] as Account[], { headers: { 'X-Total-Count': '11' } });
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('h1')?.textContent).toBe('Accounts');
    expect(root.querySelector('app-accounts-table h2')?.textContent?.trim()).toBe('All accounts');
    const link = root.querySelector<HTMLAnchorElement>('app-accounts-table tbody a');
    expect(link?.getAttribute('href')).toBe('/accounts/103');

    root.querySelector<HTMLButtonElement>('app-paginator nav button')?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toMatch(/^\/accounts\?/);
  });

  describe('add account dialog', () => {
    afterEach(() =>
      document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove()),
    );

    const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
    const button = (name: string) =>
      Array.from(dialog()?.querySelectorAll('button') ?? []).find((b) =>
        b.textContent?.includes(name),
      ) as HTMLButtonElement;
    const toasts = () =>
      TestBed.inject(Toaster)
        .toasts()
        .map((toast) => toast.message);

    /** Opens `/accounts/new` and answers the list, the choices and the current user. */
    async function openDialog() {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/accounts/new');
      http
        .expectOne((r) => r.url === '/api/accounts')
        .flush([ACCOUNT] as Account[], {
          headers: { 'X-Total-Count': '1' },
        });
      await harness.fixture.whenStable();
      (await nextRequest(http, '/api/account-options')).flush(OPTIONS);
      http.expectOne('/api/me').flush({ id: 1, firstName: 'Arthur', lastName: 'Reed' });
      await harness.fixture.whenStable();
      const loader = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
      const stable = async () => {
        await wait(0);
        await harness.fixture.whenStable();
      };
      /**
       * Types a name and returns its debounced uniqueness check. Not through a harness:
       * harnesses wait for the app to be stable, and the check stays pending until flushed.
       */
      const typeName = async (value: string) => {
        const input = document.getElementById('account-name') as HTMLInputElement;
        input.value = value;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('blur'));
        await wait(UNIQUE_NAME_DEBOUNCE_MS);
        return nextRequest(http, `/api/accounts/check-unique?name=${encodeURIComponent(value)}`);
      };
      const errors = async (label: RegExp) =>
        (
          await loader.getHarness(MatFormFieldHarness.with({ floatingLabelText: label }))
        ).getTextErrors();
      return { harness, loader, stable, typeName, errors };
    }
    it('creates an account, showing a name the server refuses on the name field', async () => {
      const { loader, stable, typeName, errors } = await openDialog();
      expect(dialog()?.textContent).toContain('New account');
      expect(document.activeElement?.id).toBe('account-name');
      const underwriter = await loader.getHarness(
        MatSelectHarness.with({ selector: '#account-underwriter' }),
      );
      expect(await underwriter.getValueText()).toBe('Arthur Reed');

      // Submitting the empty form marks every field and focuses the first invalid one.
      button('Create account').click();
      await stable();
      expect(document.activeElement?.id).toBe('account-name');
      expect(await errors(/^Account name/)).toEqual(['Account name is required.']);
      expect(await errors(/^Segment/)).toEqual(['Segment is required.']);
      http.expectNone({ method: 'POST', url: '/api/accounts' });

      const renewal = await loader.getHarness(
        MatDatepickerInputHarness.with({ selector: '#account-renewal' }),
      );
      await renewal.setValue('3/15/2099');
      await renewal.blur();
      for (const [id, option] of [
        ['account-segment', 'Retail'],
        ['account-line', 'Property'],
        ['account-appetite', 'Medium'],
        ['account-broker', 'Lockton'],
      ]) {
        const select = await loader.getHarness(MatSelectHarness.with({ selector: `#${id}` }));
        await select.open();
        await select.clickOptions({ text: option });
      }
      (await typeName('Harbor Freight Co')).flush({ unique: true });
      await stable();

      // The name was taken after the check: the server's 409 lands on the name field.
      button('Create account').click();
      await stable();
      const refused = http.expectOne({ method: 'POST', url: '/api/accounts' });
      expect(refused.request.body).toEqual({
        name: 'Harbor Freight Co',
        segment: 'Retail',
        line: 'Property',
        broker: 'Lockton',
        underwriter: 'Arthur Reed',
        renewalDate: '2099-03-15',
        appetite: 'Medium',
      });
      refused.flush({ message: 'Taken' }, { status: 409, statusText: 'Conflict' });
      await stable();
      expect(await errors(/^Account name/)).toEqual(['An account with this name already exists.']);
      expect(document.activeElement?.id).toBe('account-name');

      (await typeName('Harbor Freight Holdings')).flush({ unique: true });
      await stable();
      button('Create account').click();
      await stable();
      http
        .expectOne({ method: 'POST', url: '/api/accounts' })
        .flush({ ...ACCOUNT, id: 126, name: 'Harbor Freight Holdings' });

      // The new account opens on its page: the resolver loads it. (Not `whenStable`:
      // the navigation waits for this request.)
      const created = await nextRequest(http, '/api/accounts/126');
      expect(created.request.method).toBe('GET');
      expect(dialog()).toBeNull();
      expect(toasts().at(-1)).toBe('Account Harbor Freight Holdings created.');
    });

    it('sends a read-only role back to the list', async () => {
      TestBed.inject(Session).setRole('viewer');
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/accounts/new');

      expect(TestBed.inject(Router).url).toBe('/accounts');
      expect(dialog()).toBeNull();
      expect(toasts().at(-1)).toContain('Insufficient permissions');
      http.expectOne((r) => r.url === '/api/accounts').flush([]);
    });
  });
});
